import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { changePasswordSchema, createUsuarioSchema, updateUsuarioSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors';

function serialize(usuario: { id: string; nombre: string; email: string; rol: string; activo: boolean; createdAt: Date; updatedAt: Date; barberiaId: string }) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
    activo: usuario.activo,
    createdAt: usuario.createdAt.toISOString(),
    updatedAt: usuario.updatedAt.toISOString()
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const { q, activo } = req.query;

  const where: Record<string, unknown> = { barberiaId };
  if (activo !== undefined && activo !== '') where.activo = activo === 'true';
  if (q) {
    where.OR = [
      { nombre: { contains: String(q), mode: 'insensitive' as const } },
      { email: { contains: String(q), mode: 'insensitive' as const } }
    ];
  }

  const usuarios = await prisma.usuario.findMany({ where, orderBy: { nombre: 'asc' } });
  res.json(usuarios.map(serialize));
}

export async function create(req: Request, res: Response): Promise<void> {
  const data = createUsuarioSchema.parse(req.body);
  const barberiaId = req.barberiaId!;

  const existente = await prisma.usuario.findUnique({ where: { email: data.email.toLowerCase() } });
  if (existente) throw new ConflictError('Ya existe un usuario con ese email');

  const passwordHash = await bcrypt.hash(data.password, 10);

  const usuario = await prisma.usuario.create({
    data: {
      barberiaId,
      nombre: data.nombre.trim(),
      email: data.email.toLowerCase().trim(),
      passwordHash,
      rol: data.rol
    }
  });

  res.status(201).json(serialize(usuario));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;
  const data = updateUsuarioSchema.parse(req.body);

  const exists = await prisma.usuario.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Usuario no encontrado');

  if (data.email && data.email !== exists.email) {
    const conEmail = await prisma.usuario.findUnique({ where: { email: data.email.toLowerCase() } });
    if (conEmail && conEmail.id !== id) throw new ConflictError('Ya existe un usuario con ese email');
  }

  const usuario = await prisma.usuario.update({
    where: { id },
    data: {
      ...(data.nombre !== undefined && { nombre: data.nombre.trim() }),
      ...(data.email !== undefined && { email: data.email.toLowerCase().trim() }),
      ...(data.rol !== undefined && { rol: data.rol }),
      ...(data.activo !== undefined && { activo: data.activo })
    }
  });

  res.json(serialize(usuario));
}

export async function setActivo(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { activo } = req.body as { activo: boolean };
  const barberiaId = req.barberiaId!;

  if (typeof activo !== 'boolean') {
    res.status(400).json({ message: 'El campo "activo" es obligatorio' });
    return;
  }

  // No permitir desactivarse a sí mismo
  if (id === req.user?.id && activo === false) {
    throw new ForbiddenError('No puede desactivar su propio usuario');
  }

  const exists = await prisma.usuario.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Usuario no encontrado');

  const usuario = await prisma.usuario.update({ where: { id }, data: { activo } });
  res.json(serialize(usuario));
}

export async function cambiarPassword(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;
  const data = changePasswordSchema.parse(req.body);

  const usuario = await prisma.usuario.findFirst({ where: { id, barberiaId } });
  if (!usuario) throw new NotFoundError('Usuario no encontrado');

  // Solo el propio usuario o un admin pueden cambiar la contraseña
  const esMismo = req.user?.id === id;
  const esAdmin = req.user?.rol === 'ADMIN';
  if (!esMismo && !esAdmin) {
    throw new ForbiddenError('No tiene permisos para cambiar esta contraseña');
  }

  // Si no es admin, verificar contraseña actual
  if (!esAdmin) {
    const ok = await bcrypt.compare(data.passwordActual, usuario.passwordHash);
    if (!ok) throw new ForbiddenError('La contraseña actual es incorrecta');
  }

  const passwordHash = await bcrypt.hash(data.nuevaPassword, 10);
  await prisma.usuario.update({ where: { id }, data: { passwordHash } });

  res.json({ message: 'Contraseña actualizada correctamente' });
}
