import { z } from 'zod';
import { apellidoSchema, emailSchema, fechaSchema, nombreSchema, telefonoSchema } from './common';

export const createBarberoSchema = z.object({
  nombre: nombreSchema,
  apellido: apellidoSchema,
  telefono: telefonoSchema,
  email: emailSchema.optional().or(z.literal('')),
  especialidad: z.string().trim().max(120, 'La especialidad no puede superar 120 caracteres').optional().or(z.literal('')),
  horarioTrabajo: z
    .object({
      lunes: z.boolean().default(true),
      martes: z.boolean().default(true),
      miercoles: z.boolean().default(true),
      jueves: z.boolean().default(true),
      viernes: z.boolean().default(true),
      sabado: z.boolean().default(false),
      domingo: z.boolean().default(false),
      horaInicio: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora de inicio inválida').default('09:00'),
      horaFin: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora de fin inválida').default('19:00')
    })
    .optional(),
  fechaIncorporacion: fechaSchema.optional()
});

export const updateBarberoSchema = createBarberoSchema.partial();

export type CreateBarberoInput = z.infer<typeof createBarberoSchema>;
export type UpdateBarberoInput = z.infer<typeof updateBarberoSchema>;
