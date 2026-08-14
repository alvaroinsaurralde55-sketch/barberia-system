import { z } from 'zod';

export const emailSchema = z.string().trim().min(1, 'El email es obligatorio').email('Ingrese un email válido').max(120, 'El email no puede superar 120 caracteres');

export const telefonoSchema = z
  .string()
  .trim()
  .min(1, 'El teléfono es obligatorio')
  .regex(/^[0-9+\-\s()]{6,25}$/, 'Ingrese un teléfono válido');

export const nombreSchema = z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'El nombre no puede superar 80 caracteres');

export const apellidoSchema = z.string().trim().min(1, 'El apellido es obligatorio').max(80, 'El apellido no puede superar 80 caracteres');

// Cédula de identidad: se guarda como texto para conservar cualquier formato
// (guiones, puntos, letras, etc.). Solo se exige que no esté vacía.
export const cedulaSchema = z
  .string()
  .trim()
  .min(1, 'La cédula es obligatoria')
  .max(30, 'La cédula no puede superar 30 caracteres');

export const precioSchema = z
  .number({ invalid_type_error: 'El precio debe ser un número' })
  .nonnegative('El precio no puede ser negativo')
  .max(999999999, 'El precio es demasiado alto');

export const fechaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato AAAA-MM-DD');

export const horaSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora debe tener formato HH:MM (24h)');

export const idSchema = z.string().uuid('ID inválido');

export const booleanSchema = z.boolean().optional();

export const observacionesSchema = z.string().trim().max(500, 'Las observaciones no pueden superar 500 caracteres').optional().or(z.literal(''));
