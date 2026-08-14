import { z } from 'zod';
import { emailSchema, fechaSchema } from './common';

export const updateConfiguracionSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(120, 'El nombre no puede superar 120 caracteres').optional(),
  telefono: z.string().trim().max(25, 'El teléfono no puede superar 25 caracteres').optional().or(z.literal('')),
  email: emailSchema.optional().or(z.literal('')),
  direccion: z.string().trim().max(200, 'La dirección no puede superar 200 caracteres').optional().or(z.literal('')),
  moneda: z.string().trim().min(1, 'La moneda es obligatoria').max(10).optional(),
  logoUrl: z.string().trim().max(300, 'La URL del logo es demasiado larga').optional().or(z.literal('')),
  horarioAtencion: z
    .object({
      lunes: z.string().trim().optional().or(z.literal('')),
      martes: z.string().trim().optional().or(z.literal('')),
      miercoles: z.string().trim().optional().or(z.literal('')),
      jueves: z.string().trim().optional().or(z.literal('')),
      viernes: z.string().trim().optional().or(z.literal('')),
      sabado: z.string().trim().optional().or(z.literal('')),
      domingo: z.string().trim().optional().or(z.literal(''))
    })
    .optional(),
  datosContacto: z.record(z.string(), z.string()).optional()
});

export const reporteVentasSchema = z.object({
  desde: fechaSchema.optional(),
  hasta: fechaSchema.optional(),
  periodo: z.enum(['HOY', 'SEMANA', 'MES', 'RANGO']).default('MES')
});

export type UpdateConfiguracionInput = z.infer<typeof updateConfiguracionSchema>;
