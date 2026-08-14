import { Request, Response } from 'express';
import { reporteVentasSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { todayLocal } from '../../utils/format';

function rangoPorPeriodo(periodo: string, desde?: string, hasta?: string): { gte: Date; lte: Date } {
  const hoy = todayLocal();
  const fechaHoy = new Date(`${hoy}T00:00:00`);

  switch (periodo) {
    case 'HOY':
      return { gte: new Date(`${hoy}T00:00:00`), lte: new Date(`${hoy}T23:59:59.999`) };
    case 'SEMANA': {
      const dia = fechaHoy.getDay();
      const diff = dia === 0 ? 6 : dia - 1; // lunes como inicio
      const lunes = new Date(fechaHoy);
      lunes.setDate(fechaHoy.getDate() - diff);
      const domingo = new Date(lunes);
      domingo.setDate(lunes.getDate() + 6);
      domingo.setHours(23, 59, 59, 999);
      return { gte: lunes, lte: domingo };
    }
    case 'MES': {
      const inicio = new Date(fechaHoy.getFullYear(), fechaHoy.getMonth(), 1);
      const fin = new Date(fechaHoy.getFullYear(), fechaHoy.getMonth() + 1, 0, 23, 59, 59, 999);
      return { gte: inicio, lte: fin };
    }
    case 'RANGO':
    default: {
      if (!desde || !hasta) {
        return { gte: new Date(`${hoy}T00:00:00`), lte: new Date(`${hoy}T23:59:59.999`) };
      }
      return { gte: new Date(`${desde}T00:00:00`), lte: new Date(`${hasta}T23:59:59.999`) };
    }
  }
}

export async function reporteVentas(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const { periodo = 'MES', desde, hasta } = reporteVentasSchema.parse(req.query);
  const rango = rangoPorPeriodo(periodo, desde, hasta);

  const ventas = await prisma.venta.findMany({
    where: { barberiaId, estado: 'PAGADA', createdAt: rango },
    select: { total: true, formaPago: true }
  });

  const totalVendido = ventas.reduce((acc, v) => acc + Number(v.total), 0);
  const porForma = (forma: string) =>
    ventas.filter((v) => v.formaPago === forma).reduce((acc, v) => acc + Number(v.total), 0);

  res.json({
    periodo,
    desde: rango.gte.toISOString().slice(0, 10),
    hasta: rango.lte.toISOString().slice(0, 10),
    cantidadVentas: ventas.length,
    totalVendido,
    efectivo: porForma('EFECTIVO'),
    transferencias: porForma('TRANSFERENCIA'),
    tarjetas: porForma('TARJETA'),
    otro: porForma('OTRO')
  });
}

export async function reporteTurnos(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const { desde, hasta } = req.query;

  const where: Record<string, unknown> = { barberiaId };
  if (desde) where.fecha = { gte: new Date(`${desde}T00:00:00`) };
  if (hasta) {
    const actual = where.fecha as Record<string, unknown> | undefined;
    where.fecha = { ...(actual ?? {}), lte: new Date(`${hasta}T23:59:59.999`) };
  }

  const turnos = await prisma.turno.findMany({ where, select: { estado: true } });

  const contar = (estado: string) => turnos.filter((t) => t.estado === estado).length;

  res.json({
    total: turnos.length,
    completados: contar('COMPLETADO'),
    cancelados: contar('CANCELADO'),
    noAsistio: contar('NO_ASISTIO'),
    pendientes: contar('PENDIENTE') + contar('CONFIRMADO') + contar('EN_ESPERA') + contar('EN_ATENCION')
  });
}

export async function reporteServicios(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const { desde, hasta } = req.query;

  const where: Record<string, unknown> = { barberiaId, estado: 'COMPLETADO' };
  if (desde) where.fecha = { gte: new Date(`${desde}T00:00:00`) };
  if (hasta) {
    const actual = where.fecha as Record<string, unknown> | undefined;
    where.fecha = { ...(actual ?? {}), lte: new Date(`${hasta}T23:59:59.999`) };
  }

  const agrupado = await prisma.turno.groupBy({
    by: ['servicioId'],
    where,
    _count: { servicioId: true },
    _sum: { precio: true },
    orderBy: { _count: { servicioId: 'desc' } }
  });

  const resultado = await Promise.all(
    agrupado.map(async (g) => {
      const servicio = await prisma.servicio.findUnique({ where: { id: g.servicioId }, select: { nombre: true } });
      return {
        servicioId: g.servicioId,
        servicio: servicio?.nombre ?? 'Servicio',
        cantidad: g._count.servicioId,
        ingresos: Number(g._sum.precio ?? 0)
      };
    })
  );

  res.json(resultado);
}

export async function reporteBarberos(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const { desde, hasta } = req.query;

  const whereTurno: Record<string, unknown> = { barberiaId, estado: 'COMPLETADO' };
  if (desde) whereTurno.fecha = { gte: new Date(`${desde}T00:00:00`) };
  if (hasta) {
    const actual = whereTurno.fecha as Record<string, unknown> | undefined;
    whereTurno.fecha = { ...(actual ?? {}), lte: new Date(`${hasta}T23:59:59.999`) };
  }

  const barberos = await prisma.barbero.findMany({
    where: { barberiaId },
    include: {
      turnos: { where: whereTurno },
      ventas: { where: { barberiaId, estado: { not: 'ANULADA' } } }
    }
  });

  res.json(
    barberos.map((b) => ({
      barberoId: b.id,
      barbero: `${b.nombre} ${b.apellido}`,
      turnosRealizados: b.turnos.length,
      serviciosRealizados: b.turnos.length,
      ingresosGenerados: b.ventas.reduce((acc, v) => acc + Number(v.total), 0)
    }))
  );
}
