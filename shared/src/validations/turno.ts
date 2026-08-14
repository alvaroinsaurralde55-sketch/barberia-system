import { z } from 'zod';
import { ESTADOS_TURNO } from '../types';
import { fechaSchema, horaSchema, idSchema, observacionesSchema, precioSchema } from './common';

export const createTurnoSchema = z.object({
  clienteId: idSchema,
  barberoId: idSchema,
  servicioId: idSchema,
  fecha: fechaSchema,
  horaInicio: horaSchema,
  estado: z.enum([ESTADOS_TURNO.PENDIENTE, ESTADOS_TURNO.CONFIRMADO, ESTADOS_TURNO.EN_ESPERA, ESTADOS_TURNO.EN_ATENCION, ESTADOS_TURNO.COMPLETADO, ESTADOS_TURNO.CANCELADO, ESTADOS_TURNO.NO_ASISTIO]).default(ESTADOS_TURNO.PENDIENTE),
  precio: precioSchema.optional(),
  observaciones: observacionesSchema
});

export const updateTurnoSchema = z.object({
  clienteId: idSchema.optional(),
  barberoId: idSchema.optional(),
  servicioId: idSchema.optional(),
  fecha: fechaSchema.optional(),
  horaInicio: horaSchema.optional(),
  estado: z.enum([ESTADOS_TURNO.PENDIENTE, ESTADOS_TURNO.CONFIRMADO, ESTADOS_TURNO.EN_ESPERA, ESTADOS_TURNO.EN_ATENCION, ESTADOS_TURNO.COMPLETADO, ESTADOS_TURNO.CANCELADO, ESTADOS_TURNO.NO_ASISTIO]).optional(),
  precio: precioSchema.optional(),
  observaciones: observacionesSchema
});

export type CreateTurnoInput = z.infer<typeof createTurnoSchema>;
export type UpdateTurnoInput = z.infer<typeof updateTurnoSchema>;
