import { Request, Response } from 'express';
import { createVentaSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { ConflictError, NotFoundError } from '../../utils/errors';

function serialize(venta: { id: string; barberiaId: string; clienteId: string; barberoId: string | null; turnoId: string | null; subtotal: unknown; descuento: unknown; total: unknown; formaPago: string; estado: string; createdAt: Date; updatedAt: Date; cliente?: { nombre: string; apellido: string } | null; barbero?: { nombre: string; apellido: string } | null; turno?: { fecha: Date; horaInicio: string } | null; detalleVentas?: Array<{ id: string; cantidad: number; precioUnitario: unknown; subtotal: unknown; servicio?: { nombre: string } | null; producto?: { nombre: string } | null }> }) {
  return {
    id: venta.id,
    clienteId: venta.clienteId,
    barberoId: venta.barberoId,
    turnoId: venta.turnoId,
    subtotal: Number(venta.subtotal),
    descuento: Number(venta.descuento),
    total: Number(venta.total),
    formaPago: venta.formaPago,
    estado: venta.estado,
    createdAt: venta.createdAt.toISOString(),
    updatedAt: venta.updatedAt.toISOString(),
    cliente: venta.cliente ? `${venta.cliente.nombre} ${venta.cliente.apellido}` : null,
    barbero: venta.barbero ? `${venta.barbero.nombre} ${venta.barbero.apellido}` : null,
    turno: venta.turno
      ? {
          id: venta.turnoId,
          fecha: venta.turno.fecha.toISOString().slice(0, 10),
          horaInicio: venta.turno.horaInicio
        }
      : null,
    detalle: (venta.detalleVentas ?? []).map((d) => ({
      id: d.id,
      cantidad: d.cantidad,
      precioUnitario: Number(d.precioUnitario),
      subtotal: Number(d.subtotal),
      concepto: d.servicio?.nombre ?? d.producto?.nombre ?? 'Ítem'
    }))
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const barberiaId = req.barberiaId!;
  const { desde, hasta, clienteId, formaPago } = req.query;

  const where: Record<string, unknown> = { barberiaId, estado: { not: 'ANULADA' } };

  if (desde) where.createdAt = { gte: new Date(`${desde}T00:00:00`) };
  if (hasta) {
    const actual = where.createdAt as Record<string, unknown> | undefined;
    where.createdAt = { ...(actual ?? {}), lte: new Date(`${hasta}T23:59:59.999`) };
  }
  if (clienteId) where.clienteId = String(clienteId);
  if (formaPago) where.formaPago = String(formaPago);

  const ventas = await prisma.venta.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { cliente: true, barbero: true, turno: true, detalleVentas: { include: { servicio: true, producto: true } } }
  });

  res.json(ventas.map(serialize));
}

export async function getById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;

  const venta = await prisma.venta.findFirst({
    where: { id, barberiaId },
    include: { cliente: true, barbero: true, turno: true, detalleVentas: { include: { servicio: true, producto: true } } }
  });
  if (!venta) throw new NotFoundError('Venta no encontrada');

  res.json(serialize(venta));
}

export async function create(req: Request, res: Response): Promise<void> {
  const data = createVentaSchema.parse(req.body);
  const barberiaId = req.barberiaId!;

  // Verificar cliente
  const cliente = await prisma.cliente.findFirst({ where: { id: data.clienteId, barberiaId } });
  if (!cliente) throw new NotFoundError('El cliente seleccionado no existe');
  if (!cliente.activo) throw new ConflictError('El cliente está desactivado');

  // Verificar turno si viene
  if (data.turnoId) {
    const turno = await prisma.turno.findFirst({ where: { id: data.turnoId, barberiaId } });
    if (!turno) throw new NotFoundError('El turno asociado no existe');
    if (turno.estado !== 'COMPLETADO') {
      throw new ConflictError('El pago solo puede registrarse para turnos completados');
    }
    const ventaExistente = await prisma.venta.findFirst({ where: { turnoId: data.turnoId, estado: { not: 'ANULADA' } } });
    if (ventaExistente) {
      throw new ConflictError('Este turno ya tiene un pago registrado');
    }
  }

  // Verificar ítems y calcular subtotal
  let subtotal = 0;
  const detalleData: Array<{
    servicioId?: string;
    productoId?: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
  }> = [];

  for (const item of data.detalle) {
    if (item.servicioId) {
      const servicio = await prisma.servicio.findFirst({ where: { id: item.servicioId, barberiaId } });
      if (!servicio) throw new NotFoundError('Servicio inválido en el detalle');
      const subtotalItem = Number(servicio.precio) * item.cantidad;
      subtotal += subtotalItem;
      detalleData.push({
        servicioId: servicio.id,
        cantidad: item.cantidad,
        precioUnitario: Number(servicio.precio),
        subtotal: subtotalItem
      });
    } else if (item.productoId) {
      const producto = await prisma.producto.findFirst({ where: { id: item.productoId, barberiaId } });
      if (!producto) throw new NotFoundError('Producto inválido en el detalle');
      if (producto.stock < item.cantidad) {
        throw new ConflictError(`Stock insuficiente para "${producto.nombre}" (disponible: ${producto.stock})`);
      }
      const subtotalItem = Number(producto.precio) * item.cantidad;
      subtotal += subtotalItem;
      detalleData.push({
        productoId: producto.id,
        cantidad: item.cantidad,
        precioUnitario: Number(producto.precio),
        subtotal: subtotalItem
      });
    }
  }

  const descuento = data.descuento ?? 0;
  if (descuento > subtotal) {
    throw new ConflictError('El descuento no puede ser mayor que el subtotal');
  }
  const total = subtotal - descuento;

  // Crear venta + detalle, descontar stock
  const venta = await prisma.$transaction(async (tx) => {
    const creada = await tx.venta.create({
      data: {
        barberiaId,
        clienteId: data.clienteId,
        barberoId: data.barberoId ?? null,
        turnoId: data.turnoId ?? null,
        subtotal,
        descuento,
        total,
        formaPago: data.formaPago,
        estado: data.estado ?? 'PAGADA',
        detalleVentas: { create: detalleData }
      },
      include: { cliente: true, barbero: true, turno: true, detalleVentas: { include: { servicio: true, producto: true } } }
    });

    // Descontar stock de productos
    for (const item of detalleData) {
      if (item.productoId) {
        await tx.producto.update({
          where: { id: item.productoId },
          data: { stock: { decrement: item.cantidad } }
        });
      }
    }

    return creada;
  });

  res.status(201).json(serialize(venta));
}

export async function anular(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const barberiaId = req.barberiaId!;

  const venta = await prisma.venta.findFirst({ where: { id, barberiaId } });
  if (!venta) throw new NotFoundError('Venta no encontrada');
  if (venta.estado === 'ANULADA') {
    throw new ConflictError('La venta ya está anulada');
  }

  const anulada = await prisma.venta.update({ where: { id }, data: { estado: 'ANULADA' } });
  res.json(serialize(anulada));
}
