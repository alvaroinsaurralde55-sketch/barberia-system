import { z } from 'zod';
import { precioSchema } from './common';

export const createServicioSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'El nombre no puede superar 80 caracteres'),
  descripcion: z.string().trim().max(300, 'La descripción no puede superar 300 caracteres').optional().or(z.literal('')),
  precio: precioSchema,
  duracionMinutos: z
    .number({ invalid_type_error: 'La duración debe ser un número' })
    .int('La duración debe ser un número entero')
    .min(5, 'La duración mínima es de 5 minutos')
    .max(480, 'La duración máxima es de 480 minutos')
});

export const updateServicioSchema = createServicioSchema.partial();

export type CreateServicioInput = z.infer<typeof createServicioSchema>;
export type UpdateServicioInput = z.infer<typeof updateServicioSchema>;
