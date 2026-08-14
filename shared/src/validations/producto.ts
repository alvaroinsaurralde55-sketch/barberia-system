import { z } from 'zod';
import { precioSchema } from './common';

export const createProductoSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'El nombre no puede superar 80 caracteres'),
  descripcion: z.string().trim().max(300, 'La descripción no puede superar 300 caracteres').optional().or(z.literal('')),
  precio: precioSchema,
  stock: z.number({ invalid_type_error: 'El stock debe ser un número' }).int('El stock debe ser un entero').min(0, 'El stock no puede ser negativo'),
  stockMinimo: z.number({ invalid_type_error: 'El stock mínimo debe ser un número' }).int('El stock mínimo debe ser un entero').min(0, 'El stock mínimo no puede ser negativo')
});

export const updateProductoSchema = createProductoSchema.partial();

export type CreateProductoInput = z.infer<typeof createProductoSchema>;
export type UpdateProductoInput = z.infer<typeof updateProductoSchema>;
