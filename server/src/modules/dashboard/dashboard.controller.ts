import { Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { todayLocal } from '../../utils/format';

export async function getDashboard(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const hoy = todayLocal();

  const fechaHoy = new Date(`${hoy}T00:00:00`);
  const finHoy = new Date(`${hoy}T23:59:59.999`);

  const inicioMes = new Date(fechaHoy.getFullYear(), fechaHoy.getMonth(), 1);
  const finMes = new Date(fechaHoy.getFullYear(), fechaHoy.getMonth() + 1, 0, 23, 59, 59, 999);

  const [turnosHoy, turnosPendientes, clientesRegistrados, ingresosHoy, ingresosMes, proximosTurnos, serviciosPopulares] = await Promise.all([
    // Turnos de hoy (todos menos cancelados/no asistió)
    prisma.turno.count({
      where: {
        barberiaId,
        fecha: fechaHoy,
        estado: { notIn: ['CANCELADO', 'NO_ASISTIO'] }
      }
    }),
    // Turnos pendientes/confirmados futuros
    prisma.turno.count({
      where: {
        barberiaId,
        fecha: { gte: fechaHoy },
        estado: { in: ['PENDIENTE', 'CONFIRMADO'] }
      }
    }),
    // Clientes activos registrados
    prisma.cliente.count({ where: { barberiaId, activo: true } }),
    // Ingresos del día (ventas pagadas de hoy)
    prisma.venta.aggregate({
      where: { barberiaId, createdAt: { gte: fechaHoy, lte: finHoy }, estado: 'PAGADA' },
      _sum: { total: true }
    }),
    // Ingresos del mes
    prisma.venta.aggregate({
      where: { barberiaId, createdAt: { gte: inicioMes, lte: finMes }, estado: 'PAGADA' },
      _sum: { total: true }
    }),
    // Próximos turnos (hoy y futuros, activos)
    prisma.turno.findMany({
      where: {
        barberiaId,
        fecha: { gte: fechaHoy },
        estado: { in: ['PENDIENTE', 'CONFIRMADO', 'EN_ESPERA', 'EN_ATENCION'] }
      },
      orderBy: [{ fecha: 'asc' }, { horaInicio: 'asc' }],
      take: 8,
      include: { cliente: true, barbero: true, servicio: true }
    }),
    // Servicios más realizados (turnos completados)
    prisma.turno.groupBy({
      by: ['servicioId'],
      where: { barberiaId, estado: 'COMPLETADO' },
      _count: { servicioId: true },
      orderBy: { _count: { servicioId: 'desc' } },
      take: 5
    })
  ]);

  // Resolver nombres de servicios populares
  const serviciosPopularesConNombre = await Promise.all(
    serviciosPopulares.map(async (s) => {
      const servicio = await prisma.servicio.findUnique({
        where: { id: s.servicioId },
        select: { nombre: true, precio: true }
      });
      return {
        servicioId: s.servicioId,
        nombre: servicio?.nombre ?? 'Servicio',
        cantidad: s._count.servicioId,
        ingreso: servicio ? Number(servicio.precio) * s._count.servicioId : 0
      };
    })
  );

  res.json({
    estadisticas: {
      turnosHoy,
      turnosPendientes,
      clientesRegistrados,
      ingresosHoy: ingresosHoy._sum.total ?? 0,
      ingresosMes: ingresosMes._sum.total ?? 0
    },
    proximosTurnos: proximosTurnos.map((t) => ({
      id: t.id,
      fecha: t.fecha.toISOString().slice(0, 10),
      horaInicio: t.horaInicio,
      horaFin: t.horaFin,
      cliente: `${t.cliente.nombre} ${t.cliente.apellido}`,
      servicio: t.servicio.nombre,
      barbero: `${t.barbero.nombre} ${t.barbero.apellido}`,
      estado: t.estado
    })),
    serviciosPopulares: serviciosPopularesConNombre
  });
}
