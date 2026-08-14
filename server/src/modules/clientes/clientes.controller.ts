import { Request, Response } from 'express';
import { createClienteSchema, updateClienteSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { ConflictError, NotFoundError } from '../../utils/errors';
import { todayLocal } from '../../utils/format';

function serialize(cliente: { id: string; nombre: string; apellido: string; cedula: string; telefono: string; email: string | null; fechaNacimiento: Date | null; observaciones: string | null; activo: boolean; createdAt: Date; updatedAt: Date; barberiaId: string }) {
  return {
    ...cliente,
    email: cliente.email ?? '',
    observaciones: cliente.observaciones ?? '',
    fechaNacimiento: cliente.fechaNacimiento ? cliente.fechaNacimiento.toISOString().slice(0, 10) : null,
    createdAt: cliente.createdAt.toISOString(),
    updatedAt: cliente.updatedAt.toISOString()
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const { q, activo } = req.query;
  const barberiaId = req.barberiaId!;

  const where: Record<string, unknown> = { barberiaId };
  if (activo !== undefined && activo !== '') {
    where.activo = activo === 'true';
  }
  if (q) {
    const term = String(q);
    where.OR = [
      { nombre: { contains: term, mode: 'insensitive' } },
      { apellido: { contains: term, mode: 'insensitive' } },
      { cedula: { contains: term, mode: 'insensitive' } },
      { telefono: { contains: term } },
      { email: { contains: term, mode: 'insensitive' } }
    ];
  }

  const clientes = await prisma.cliente.findMany({
    where,
    orderBy: [{ apellido: 'asc' }, { nombre: 'asc' }],
    include: { _count: { select: { turnos: true } } }
  });

  res.json(clientes.map(serialize));
}

export async function getById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;

  const cliente = await prisma.cliente.findFirst({
    where: { id, barberiaId },
    include: {
      turnos: {
        orderBy: { fecha: 'desc' },
        include: { servicio: true, barbero: true }
      },
      ventas: {
        orderBy: { createdAt: 'desc' },
        include: { detalleVentas: { include: { servicio: true, producto: true } } }
      }
    }
  });

  if (!cliente) throw new NotFoundError('Cliente no encontrado');

  const totalGastado = cliente.ventas
    .filter((v) => v.estado !== 'ANULADA')
    .reduce((acc, v) => acc + Number(v.total), 0);

  const serviciosRealizados = cliente.turnos.filter((t) => t.estado === 'COMPLETADO').length;

  res.json({
    ...serialize(cliente),
    historialTurnos: cliente.turnos.map((t) => ({
      id: t.id,
      fecha: t.fecha.toISOString().slice(0, 10),
      horaInicio: t.horaInicio,
      servicio: t.servicio.nombre,
      barbero: `${t.barbero.nombre} ${t.barbero.apellido}`,
      precio: Number(t.precio),
      estado: t.estado
    })),
    ventas: cliente.ventas.map((v) => ({
      id: v.id,
      total: Number(v.total),
      formaPago: v.formaPago,
      estado: v.estado,
      fecha: v.createdAt.toISOString().slice(0, 10),
      items: v.detalleVentas.length
    })),
    totalGastado,
    serviciosRealizados
  });
}

export async function create(req: Request, res: Response): Promise<void> {
  const data = createClienteSchema.parse(req.body);
  const barberiaId = req.barberiaId!;

  const duplicado = await prisma.cliente.findFirst({
    where: { barberiaId, cedula: data.cedula }
  });
  if (duplicado) throw new ConflictError('Ya existe un cliente registrado con esa cédula');

  const cliente = await prisma.cliente.create({
    data: {
      barberiaId,
      nombre: data.nombre.trim(),
      apellido: data.apellido.trim(),
      cedula: data.cedula.trim(),
      telefono: data.telefono.trim(),
      email: data.email?.trim() || null,
      fechaNacimiento: data.fechaNacimiento ? new Date(`${data.fechaNacimiento}T00:00:00`) : null,
      observaciones: data.observaciones?.trim() || null
    }
  });

  res.status(201).json(serialize(cliente));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;
  const data = updateClienteSchema.parse(req.body);

  const exists = await prisma.cliente.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Cliente no encontrado');

  if (data.cedula !== undefined) {
    const duplicado = await prisma.cliente.findFirst({
      where: { barberiaId, cedula: data.cedula.trim(), NOT: { id } }
    });
    if (duplicado) throw new ConflictError('Ya existe un cliente registrado con esa cédula');
  }

  const cliente = await prisma.cliente.update({
    where: { id },
    data: {
      ...(data.nombre !== undefined && { nombre: data.nombre.trim() }),
      ...(data.apellido !== undefined && { apellido: data.apellido.trim() }),
      ...(data.cedula !== undefined && { cedula: data.cedula.trim() }),
      ...(data.telefono !== undefined && { telefono: data.telefono.trim() }),
      ...(data.email !== undefined && { email: data.email?.trim() || null }),
      ...(data.fechaNacimiento !== undefined && { fechaNacimiento: data.fechaNacimiento ? new Date(`${data.fechaNacimiento}T00:00:00`) : null }),
      ...(data.observaciones !== undefined && { observaciones: data.observaciones?.trim() || null })
    }
  });

  res.json(serialize(cliente));
}

export async function setActivo(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { activo } = req.body as { activo: boolean };
  const barberiaId = req.barberiaId!;

  if (typeof activo !== 'boolean') {
    res.status(400).json({ message: 'El campo "activo" es obligatorio' });
    return;
  }

  const exists = await prisma.cliente.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Cliente no encontrado');

  const cliente = await prisma.cliente.update({ where: { id }, data: { activo } });
  res.json(serialize(cliente));
}
