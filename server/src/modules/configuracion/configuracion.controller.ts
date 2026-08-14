import { Request, Response } from 'express';
import { updateConfiguracionSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { NotFoundError } from '../../utils/errors';

function serialize(config: { id: string; barberiaId: string; logoUrl: string | null; horarioAtencion: unknown; datosContacto: unknown; createdAt: Date; updatedAt: Date }, barberia: { nombre: string; telefono: string | null; email: string | null; direccion: string | null; moneda: string }) {
  return {
    id: config.id,
    barberiaId: config.barberiaId,
    nombre: barberia.nombre,
    telefono: barberia.telefono ?? '',
    email: barberia.email ?? '',
    direccion: barberia.direccion ?? '',
    moneda: barberia.moneda,
    logoUrl: config.logoUrl ?? '',
    horarioAtencion: config.horarioAtencion ?? null,
    datosContacto: config.datosContacto ?? null,
    createdAt: config.createdAt.toISOString(),
    updatedAt: config.updatedAt.toISOString()
  };
}

export async function get(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;

  const barberia = await prisma.barberia.findUnique({ where: { id: barberiaId } });
  if (!barberia) throw new NotFoundError('Barbería no encontrada');

  let config = await prisma.configuracion.findUnique({ where: { barberiaId } });
  if (!config) {
    config = await prisma.configuracion.create({ data: { barberiaId } });
  }

  res.json(serialize(config, barberia));
}

export async function update(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const data = updateConfiguracionSchema.parse(req.body);

  const barberia = await prisma.barberia.findUnique({ where: { id: barberiaId } });
  if (!barberia) throw new NotFoundError('Barbería no encontrada');

  // Actualizar datos base de la barbería
  await prisma.barberia.update({
    where: { id: barberiaId },
    data: {
      ...(data.nombre !== undefined && { nombre: data.nombre.trim() }),
      ...(data.telefono !== undefined && { telefono: data.telefono?.trim() || null }),
      ...(data.email !== undefined && { email: data.email?.trim() || null }),
      ...(data.direccion !== undefined && { direccion: data.direccion?.trim() || null }),
      ...(data.moneda !== undefined && { moneda: data.moneda.trim().toUpperCase() })
    }
  });

  let config = await prisma.configuracion.findUnique({ where: { barberiaId } });
  if (!config) {
    config = await prisma.configuracion.create({ data: { barberiaId } });
  }

  config = await prisma.configuracion.update({
    where: { id: config.id },
    data: {
      ...(data.logoUrl !== undefined && { logoUrl: data.logoUrl?.trim() || null }),
      ...(data.horarioAtencion !== undefined && { horarioAtencion: data.horarioAtencion }),
      ...(data.datosContacto !== undefined && { datosContacto: data.datosContacto })
    }
  });

  const updated = await prisma.barberia.findUniqueOrThrow({ where: { id: barberiaId } });
  res.json(serialize(config, updated));
}
