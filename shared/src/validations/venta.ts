import { z } from 'zod';
import { ESTADOS_VENTA, FORMAS_PAGO } from '../types';
import { idSchema, precioSchema } from './common';

const detalleVentaSchema = z
  .object({
    servicioId: idSchema.optional(),
    productoId: idSchema.optional(),
    cantidad: z.number().int('La cantidad debe ser un entero').min(1, 'La cantidad mínima es 1').default(1),
    precioUnitario: precioSchema.optional()
  })
  .refine((d) => d.servicioId || d.productoId, 'Cada detalle debe tener un servicio o un producto')
  .refine((d) => !(d.servicioId && d.productoId), 'Un detalle no puede tener servicio y producto a la vez');

export const createVentaSchema = z.object({
  clienteId: idSchema,
  barberoId: idSchema.optional().nullable(),
  turnoId: idSchema.optional().nullable(),
  detalle: z.array(detalleVentaSchema).min(1, 'La venta debe tener al menos un ítem'),
  descuento: precioSchema.default(0),
  formaPago: z.enum([FORMAS_PAGO.EFECTIVO, FORMAS_PAGO.TRANSFERENCIA, FORMAS_PAGO.TARJETA, FORMAS_PAGO.OTRO]),
  estado: z.enum([ESTADOS_VENTA.PAGADA, ESTADOS_VENTA.PENDIENTE]).default(ESTADOS_VENTA.PAGADA)
});

export type CreateVentaInput = z.infer<typeof createVentaSchema>;
