export const ROLES = {
  ADMIN: 'ADMIN',
  RECEPCION: 'RECEPCION'
} as const;

export type Rol = (typeof ROLES)[keyof typeof ROLES];

export const ESTADOS_TURNO = {
  PENDIENTE: 'PENDIENTE',
  CONFIRMADO: 'CONFIRMADO',
  EN_ESPERA: 'EN_ESPERA',
  EN_ATENCION: 'EN_ATENCION',
  COMPLETADO: 'COMPLETADO',
  CANCELADO: 'CANCELADO',
  NO_ASISTIO: 'NO_ASISTIO'
} as const;

export type EstadoTurno = (typeof ESTADOS_TURNO)[keyof typeof ESTADOS_TURNO];

export const ESTADOS_TURNO_ACTIVOS = [
  ESTADOS_TURNO.PENDIENTE,
  ESTADOS_TURNO.CONFIRMADO,
  ESTADOS_TURNO.EN_ESPERA,
  ESTADOS_TURNO.EN_ATENCION
] as const;

export const FORMAS_PAGO = {
  EFECTIVO: 'EFECTIVO',
  TRANSFERENCIA: 'TRANSFERENCIA',
  TARJETA: 'TARJETA',
  OTRO: 'OTRO'
} as const;

export type FormaPago = (typeof FORMAS_PAGO)[keyof typeof FORMAS_PAGO];

export const ESTADOS_VENTA = {
  PAGADA: 'PAGADA',
  PENDIENTE: 'PENDIENTE',
  ANULADA: 'ANULADA'
} as const;

export type EstadoVenta = (typeof ESTADOS_VENTA)[keyof typeof ESTADOS_VENTA];
