import { Request, Response } from 'express';
import { createProductoSchema, updateProductoSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { ConflictError, NotFoundError } from '../../utils/errors';

function serialize(producto: { id: string; nombre: string; descripcion: string | null; precio: unknown; stock: number; stockMinimo: number; activo: boolean; createdAt: Date; updatedAt: Date; barberiaId: string }) {
  return {
    ...producto,
    descripcion: producto.descripcion ?? '',
    precio: Number(producto.precio),
    stockBajo: producto.stock <= producto.stockMinimo,
    createdAt: producto.createdAt.toISOString(),
    updatedAt: producto.updatedAt.toISOString()
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const { q, activo, stockBajo } = req.query;
  const barberiaId = req.barberiaId!;

  const where: Record<string, unknown> = { barberiaId };
  if (activo !== undefined && activo !== '') {
    where.activo = activo === 'true';
  }
  if (stockBajo === 'true') {
    where.stock = { lte: prisma.producto.fields.stockMinimo };
  }
  if (q) {
    where.OR = [
      { nombre: { contains: String(q), mode: 'insensitive' as const } },
      { descripcion: { contains: String(q), mode: 'insensitive' as const } }
    ];
  }

  const productos = await prisma.producto.findMany({
    where,
    orderBy: { nombre: 'asc' }
  });

  res.json(productos.map(serialize));
}

export async function create(req: Request, res: Response): Promise<void> {
  const data = createProductoSchema.parse(req.body);
  const barberiaId = req.barberiaId!;

  const duplicado = await prisma.producto.findFirst({
    where: { barberiaId, nombre: data.nombre.trim() }
  });
  if (duplicado) throw new ConflictError('Ya existe un producto con ese nombre');

  const producto = await prisma.producto.create({
    data: {
      barberiaId,
      nombre: data.nombre.trim(),
      descripcion: data.descripcion?.trim() || null,
      precio: data.precio,
      stock: data.stock,
      stockMinimo: data.stockMinimo
    }
  });

  res.status(201).json(serialize(producto));
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;
  const data = updateProductoSchema.parse(req.body);

  const exists = await prisma.producto.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Producto no encontrado');

  const producto = await prisma.producto.update({
    where: { id },
    data: {
      ...(data.nombre !== undefined && { nombre: data.nombre.trim() }),
      ...(data.descripcion !== undefined && { descripcion: data.descripcion?.trim() || null }),
      ...(data.precio !== undefined && { precio: data.precio }),
      ...(data.stock !== undefined && { stock: data.stock }),
      ...(data.stockMinimo !== undefined && { stockMinimo: data.stockMinimo })
    }
  });

  res.json(serialize(producto));
}

export async function setActivo(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { activo } = req.body as { activo: boolean };
  const barberiaId = req.barberiaId!;

  if (typeof activo !== 'boolean') {
    res.status(400).json({ message: 'El campo "activo" es obligatorio' });
    return;
  }

  const exists = await prisma.producto.findFirst({ where: { id, barberiaId } });
  if (!exists) throw new NotFoundError('Producto no encontrado');

  const producto = await prisma.producto.update({ where: { id }, data: { activo } });
  res.json(serialize(producto));
}
