import { z } from 'zod';
import { ROLES } from '../types';
import { emailSchema, nombreSchema } from './common';

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'La contraseña es obligatoria')
});

export const createUsuarioSchema = z.object({
  nombre: nombreSchema,
  email: emailSchema,
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(100, 'La contraseña es demasiado larga'),
  rol: z.enum([ROLES.ADMIN, ROLES.RECEPCION])
});

export const updateUsuarioSchema = z.object({
  nombre: nombreSchema.optional(),
  email: emailSchema.optional(),
  rol: z.enum([ROLES.ADMIN, ROLES.RECEPCION]).optional(),
  activo: z.boolean().optional()
});

export const changePasswordSchema = z.object({
  passwordActual: z.string().min(1, 'La contraseña actual es obligatoria'),
  nuevaPassword: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres').max(100, 'La nueva contraseña es demasiado larga')
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUsuarioInput = z.infer<typeof createUsuarioSchema>;
export type UpdateUsuarioInput = z.infer<typeof updateUsuarioSchema>;
