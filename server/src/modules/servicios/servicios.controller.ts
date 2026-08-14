import { Request, Response } from 'express';
import { createServicioSchema, updateServicioSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { ConflictError, NotFoundError } from '../../utils/errors';

function serialize(servicio: { id: string; nombre: string; descripcion: string | null; precio: unknown; duracionMinutos: number; activo: boolean; createdAt: Date; updatedAt: Date; barberiaId: string }) {
  return {
    ...servicio,
    descripcion: servicio.descripcion ?? '',
    precio: Number(servicio.precio),
    createdAt: servicio.createdAt.toISOString(),
    updatedAt: servicio.updatedAt.toISOString()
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
    where.OR = [
      { nombre: { contains: String(q), mode: 'insensitive' as const } },
      { descripcion: { contains: String(q), mode: 'insensitive' as const } }
    ];
  }

  const servicios = await prisma.servicio.findMany({
    where,
    orderBy: { nombre: 'asc' }
  });

  res.json(servicios.map(serialize));
}

export async function getById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;

  const servicio = await prisma.servicio.findFirst({ where: { id, barberiaId } });
  if (!servicio) throw new NotFoundError('Servicio no encontrado');

  res.json(serialize(servicio));
}

export async function create(req: Request, res: Response): Promise<void> {
  const data = createServicioSchema.parse(req.body);
  const barberiaId = req.barberiaId!;

  const duplicado = await prisma.servicio.findFirst({
    where: { barberiaId, nombre: data.nombre.trim(), activo: true }
  });
  if (duplicado) {
    throw new ConflictError('Ya existe un servicio con ese nombre');
  }

  const servicio = await prisma.servicio.create({
    data: {
      barberiaId,
      nombre: data.nombre.trim(),
      descripcion: data.descripcion?.trim() || null,
      precio: data.precio,
      duracionMinutos: data.duracionMinutos
    }
  });

  res.status(201).json(serialize(servicio));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;
  const data = updateServicioSchema.parse(req.body);

  const exists = await prisma.servicio.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Servicio no encontrado');

  const servicio = await prisma.servicio.update({
    where: { id },
    data: {
      ...(data.nombre !== undefined && { nombre: data.nombre.trim() }),
      ...(data.descripcion !== undefined && { descripcion: data.descripcion?.trim() || null }),
      ...(data.precio !== undefined && { precio: data.precio }),
      ...(data.duracionMinutos !== undefined && { duracionMinutos: data.duracionMinutos })
    }
  });

  res.json(serialize(servicio));
}

export async function setActivo(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { activo } = req.body as { activo: boolean };
  const barberiaId = req.barberiaId!;

  if (typeof activo !== 'boolean') {
    res.status(400).json({ message: 'El campo "activo" es obligatorio' });
    return;
  }

  const exists = await prisma.servicio.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Servicio no encontrado');

  const servicio = await prisma.servicio.update({ where: { id }, data: { activo } });
  res.json(serialize(servicio));
}
