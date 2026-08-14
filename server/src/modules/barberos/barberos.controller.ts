import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { createBarberoSchema, updateBarberoSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { NotFoundError } from '../../utils/errors';

function serialize(barbero: { id: string; nombre: string; apellido: string; telefono: string; email: string | null; especialidad: string | null; horarioTrabajo: unknown; activo: boolean; fechaIncorporacion: Date | null; createdAt: Date; updatedAt: Date; barberiaId: string }) {
  return {
    ...barbero,
    email: barbero.email ?? '',
    especialidad: barbero.especialidad ?? '',
    horarioTrabajo: barbero.horarioTrabajo ?? null,
    fechaIncorporacion: barbero.fechaIncorporacion ? barbero.fechaIncorporacion.toISOString().slice(0, 10) : null,
    createdAt: barbero.createdAt.toISOString(),
    updatedAt: barbero.updatedAt.toISOString()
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
      { especialidad: { contains: term, mode: 'insensitive' } }
    ];
  }

  const barberos = await prisma.barbero.findMany({
    where,
    orderBy: [{ apellido: 'asc' }, { nombre: 'asc' }],
    include: { _count: { select: { turnos: true } } }
  });

  res.json(barberos.map(serialize));
}

export async function getById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;

  const barbero = await prisma.barbero.findFirst({
    where: { id, barberiaId },
    include: {
      turnos: {
        where: { estado: { not: 'CANCELADO' } },
        include: { servicio: true }
      },
      ventas: { where: { estado: { not: 'ANULADA' } } }
    }
  });

  if (!barbero) throw new NotFoundError('Barbero no encontrado');

  const turnosRealizados = barbero.turnos.filter((t) => t.estado === 'COMPLETADO').length;
  const serviciosRealizados = barbero.turnos.filter((t) => t.estado === 'COMPLETADO').length;
  const ingresosGenerados = barbero.ventas.reduce((acc, v) => acc + Number(v.total), 0);

  res.json({
    ...serialize(barbero),
    estadisticas: {
      turnosRealizados,
      serviciosRealizados,
      ingresosGenerados
    }
  });
}

export async function create(req: Request, res: Response): Promise<void> {
  const data = createBarberoSchema.parse(req.body);
  const barberiaId = req.barberiaId!;

  const barbero = await prisma.barbero.create({
    data: {
      barberiaId,
      nombre: data.nombre.trim(),
      apellido: data.apellido.trim(),
      telefono: data.telefono.trim(),
      email: data.email?.trim() || null,
      especialidad: data.especialidad?.trim() || null,
      horarioTrabajo: data.horarioTrabajo ?? Prisma.JsonNull,
      fechaIncorporacion: data.fechaIncorporacion ? new Date(`${data.fechaIncorporacion}T00:00:00`) : new Date()
    }
  });

  res.status(201).json(serialize(barbero));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;
  const data = updateBarberoSchema.parse(req.body);

  const exists = await prisma.barbero.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Barbero no encontrado');

  const barbero = await prisma.barbero.update({
    where: { id },
    data: {
      ...(data.nombre !== undefined && { nombre: data.nombre.trim() }),
      ...(data.apellido !== undefined && { apellido: data.apellido.trim() }),
      ...(data.telefono !== undefined && { telefono: data.telefono.trim() }),
      ...(data.email !== undefined && { email: data.email?.trim() || null }),
      ...(data.especialidad !== undefined && { especialidad: data.especialidad?.trim() || null }),
      ...(data.horarioTrabajo !== undefined && { horarioTrabajo: data.horarioTrabajo ?? Prisma.JsonNull }),
      ...(data.fechaIncorporacion !== undefined && { fechaIncorporacion: data.fechaIncorporacion ? new Date(`${data.fechaIncorporacion}T00:00:00`) : null })
    }
  });

  res.json(serialize(barbero));
}

export async function setActivo(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { activo } = req.body as { activo: boolean };
  const barberiaId = req.barberiaId!;

  if (typeof activo !== 'boolean') {
    res.status(400).json({ message: 'El campo "activo" es obligatorio' });
    return;
  }

  const exists = await prisma.barbero.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Barbero no encontrado');

  const barbero = await prisma.barbero.update({ where: { id }, data: { activo } });
  res.json(serialize(barbero));
}
