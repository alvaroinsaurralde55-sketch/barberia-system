import { z } from 'zod';
import { apellidoSchema, cedulaSchema, emailSchema, fechaSchema, nombreSchema, observacionesSchema, telefonoSchema } from './common';

export const createClienteSchema = z.object({
  nombre: nombreSchema,
  apellido: apellidoSchema,
  cedula: cedulaSchema,
  telefono: telefonoSchema,
  email: emailSchema.optional().or(z.literal('')),
  fechaNacimiento: fechaSchema.optional().or(z.literal('')),
  observaciones: observacionesSchema
});

export const updateClienteSchema = createClienteSchema.partial();

export type CreateClienteInput = z.infer<typeof createClienteSchema>;
export type UpdateClienteInput = z.infer<typeof updateClienteSchema>;
