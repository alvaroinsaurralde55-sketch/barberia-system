import { Request, Response } from 'express';
import { createTurnoSchema, updateTurnoSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { ConflictError, NotFoundError } from '../../utils/errors';
import { calcularHoraFin, validarDisponibilidad, validarRangoHorario } from './disponibilidad.service';

function serialize(turno: { id: string; barberiaId: string; clienteId: string; barberoId: string; servicioId: string; fecha: Date; horaInicio: string; horaFin: string; precio: unknown; estado: string; observaciones: string | null; createdAt: Date; updatedAt: Date; cliente?: { nombre: string; apellido: string } | null; barbero?: { nombre: string; apellido: string } | null; servicio?: { nombre: string; duracionMinutos: number } | null }) {
  return {
    id: turno.id,
    clienteId: turno.clienteId,
    barberoId: turno.barberoId,
    servicioId: turno.servicioId,
    fecha: turno.fecha.toISOString().slice(0, 10),
    horaInicio: turno.horaInicio,
    horaFin: turno.horaFin,
    precio: Number(turno.precio),
    estado: turno.estado,
    observaciones: turno.observaciones ?? '',
    createdAt: turno.createdAt.toISOString(),
    updatedAt: turno.updatedAt.toISOString(),
    cliente: turno.cliente ? `${turno.cliente.nombre} ${turno.cliente.apellido}` : null,
    barbero: turno.barbero ? `${turno.barbero.nombre} ${turno.barbero.apellido}` : null,
    servicio: turno.servicio?.nombre ?? null,
    duracionMinutos: turno.servicio?.duracionMinutos ?? 0
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const { desde, hasta, barberoId, clienteId, estado } = req.query;

  const where: Record<string, unknown> = { barberiaId };

  if (desde) where.fecha = { gte: new Date(`${desde}T00:00:00`) };
  if (hasta) {
    const actual = where.fecha as Record<string, unknown> | undefined;
    where.fecha = { ...(actual ?? {}), lte: new Date(`${hasta}T23:59:59.999`) };
  }
  if (barberoId) where.barberoId = String(barberoId);
  if (clienteId) where.clienteId = String(clienteId);
  if (estado) where.estado = String(estado);

  const turnos = await prisma.turno.findMany({
    where,
    orderBy: [{ fecha: 'asc' }, { horaInicio: 'asc' }],
    include: { cliente: true, barbero: true, servicio: true }
  });

  res.json(turnos.map(serialize));
}

export async function getById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;

  const turno = await prisma.turno.findFirst({
    where: { id, barberiaId },
    include: { cliente: true, barbero: true, servicio: true }
  });
  if (!turno) throw new NotFoundError('Turno no encontrado');

  res.json(serialize(turno));
}

export async function create(req: Request, res: Response): Promise<void> {
  const data = createTurnoSchema.parse(req.body);
  const barberiaId = req.barberiaId!;

  const servicio = await prisma.servicio.findFirst({ where: { id: data.servicioId, barberiaId } });
  if (!servicio) throw new NotFoundError('El servicio seleccionado no existe');

  validarRangoHorario(data.horaInicio);

  await validarDisponibilidad({
    barberiaId,
    barberoId: data.barberoId,
    servicioId: data.servicioId,
    clienteId: data.clienteId,
    fecha: data.fecha,
    horaInicio: data.horaInicio,
    duracionMinutos: servicio.duracionMinutos
  });

  const precio = data.precio ?? Number(servicio.precio);

  const turno = await prisma.turno.create({
    data: {
      barberiaId,
      clienteId: data.clienteId,
      barberoId: data.barberoId,
      servicioId: data.servicioId,
      fecha: new Date(`${data.fecha}T00:00:00`),
      horaInicio: data.horaInicio,
      horaFin: calcularHoraFin(data.horaInicio, servicio.duracionMinutos),
      precio,
      estado: data.estado ?? 'PENDIENTE',
      observaciones: data.observaciones?.trim() || null
    }
  });

  res.status(201).json(serialize(turno));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;
  const data = updateTurnoSchema.parse(req.body);

  const exists = await prisma.turno.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Turno no encontrado');

  // Determinar servicio (nuevo o existente) para duración y precio
  const servicioId = data.servicioId ?? exists.servicioId;
  const servicio = await prisma.servicio.findFirst({ where: { id: servicioId, barberiaId } });
  if (!servicio) throw new NotFoundError('El servicio seleccionado no existe');

  const fecha = data.fecha ?? exists.fecha.toISOString().slice(0, 10);
  const horaInicio = data.horaInicio ?? exists.horaInicio;

  validarRangoHorario(horaInicio);

  // Si cambia fecha/hora/barbero/servicio, revalidar disponibilidad
  const requiereValidacion =
    data.fecha !== undefined || data.horaInicio !== undefined || data.barberoId !== undefined || data.servicioId !== undefined;

  if (requiereValidacion) {
    await validarDisponibilidad({
      barberiaId,
      barberoId: data.barberoId ?? exists.barberoId,
      servicioId: servicioId,
      clienteId: data.clienteId ?? exists.clienteId,
      fecha,
      horaInicio,
      duracionMinutos: servicio.duracionMinutos,
      turnoIdExcluido: id
    });
  }

  const turno = await prisma.turno.update({
    where: { id },
    data: {
      ...(data.clienteId !== undefined && { clienteId: data.clienteId }),
      ...(data.barberoId !== undefined && { barberoId: data.barberoId }),
      ...(data.servicioId !== undefined && { servicioId: data.servicioId }),
      ...(data.fecha !== undefined && { fecha: new Date(`${data.fecha}T00:00:00`) }),
      ...(data.horaInicio !== undefined && { horaInicio: data.horaInicio }),
      ...(data.estado !== undefined && { estado: data.estado }),
      ...(data.precio !== undefined && { precio: data.precio }),
      ...(data.observaciones !== undefined && { observaciones: data.observaciones?.trim() || null }),
      ...(requiereValidacion && { horaFin: calcularHoraFin(horaInicio, servicio.duracionMinutos), precio: Number(servicio.precio) })
    }
  });

  res.json(serialize(turno));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;
  const { estado } = req.body as { estado?: string };

  if (!estado) {
    res.status(400).json({ message: 'El campo "estado" es obligatorio' });
    return;
  }

  const turno = await prisma.turno.findFirst({ where: { id, barberiaId } });
  if (!turno) throw new NotFoundError('Turno no encontrado');

  const updated = await prisma.turno.update({
    where: { id },
    data: { estado: estado as never }
  });

  res.json(serialize(updated));
}

export async function cancelar(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;

  const turno = await prisma.turno.findFirst({ where: { id, barberiaId } });
  if (!turno) throw new NotFoundError('Turno no encontrado');
  if (turno.estado === 'COMPLETADO') {
    throw new ConflictError('No se puede cancelar un turno ya completado');
  }

  const updated = await prisma.turno.update({
    where: { id },
    data: { estado: 'CANCELADO' }
  });

  res.json(serialize(updated));
}
