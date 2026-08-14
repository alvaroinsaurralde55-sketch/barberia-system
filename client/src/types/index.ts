export type Rol = 'ADMIN' | 'RECEPCION';

export type EstadoTurno = 'PENDIENTE' | 'CONFIRMADO' | 'EN_ESPERA' | 'EN_ATENCION' | 'COMPLETADO' | 'CANCELADO' | 'NO_ASISTIO';

export type FormaPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'OTRO';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  barberiaId: string;
}

export interface Cliente {
  id: string;
  nombre: string;
  apellido: string;
  cedula: string;
  telefono: string;
  email: string;
  fechaNacimiento: string | null;
  observaciones: string;
  activo: boolean;
  createdAt: string;
  _count?: { turnos: number };
}

export interface Barbero {
  id: string;
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  especialidad: string;
  horarioTrabajo: {
    lunes?: boolean;
    martes?: boolean;
    miercoles?: boolean;
    jueves?: boolean;
    viernes?: boolean;
    sabado?: boolean;
    domingo?: boolean;
    horaInicio?: string;
    horaFin?: string;
  } | null;
  activo: boolean;
  fechaIncorporacion: string | null;
  _count?: { turnos: number };
}

export interface Servicio {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  duracionMinutos: number;
  activo: boolean;
}

export interface Turno {
  id: string;
  clienteId: string;
  barberoId: string;
  servicioId: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  precio: number;
  estado: EstadoTurno;
  observaciones: string;
  cliente: string | null;
  barbero: string | null;
  servicio: string | null;
  duracionMinutos: number;
}

export interface DetalleVenta {
  id: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  concepto: string;
}

export interface Venta {
  id: string;
  clienteId: string;
  barberoId: string | null;
  turnoId: string | null;
  subtotal: number;
  descuento: number;
  total: number;
  formaPago: FormaPago;
  estado: string;
  createdAt: string;
  cliente: string | null;
  barbero: string | null;
  turno: { id: string; fecha: string; horaInicio: string } | null;
  detalle: DetalleVenta[];
}

export interface Producto {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  stockMinimo: number;
  activo: boolean;
  stockBajo: boolean;
}

export interface Configuracion {
  id: string;
  barberiaId: string;
  nombre: string;
  telefono: string;
  email: string;
  direccion: string;
  moneda: string;
  logoUrl: string;
  horarioAtencion: Record<string, string> | null;
  datosContacto: Record<string, string> | null;
}

export interface DashboardData {
  estadisticas: {
    turnosHoy: number;
    turnosPendientes: number;
    clientesRegistrados: number;
    ingresosHoy: number;
    ingresosMes: number;
  };
  proximosTurnos: Array<{
    id: string;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    cliente: string;
    servicio: string;
    barbero: string;
    estado: EstadoTurno;
  }>;
  serviciosPopulares: Array<{
    servicioId: string;
    nombre: string;
    cantidad: number;
    ingreso: number;
  }>;
}

export interface ReporteVentas {
  periodo: string;
  desde: string;
  hasta: string;
  cantidadVentas: number;
  totalVendido: number;
  efectivo: number;
  transferencias: number;
  tarjetas: number;
  otro: number;
}

export interface ReporteTurnos {
  total: number;
  completados: number;
  cancelados: number;
  noAsistio: number;
  pendientes: number;
}

export interface ReporteServicios {
  servicioId: string;
  servicio: string;
  cantidad: number;
  ingresos: number;
}

export interface ReporteBarbero {
  barberoId: string;
  barbero: string;
  turnosRealizados: number;
  serviciosRealizados: number;
  ingresosGenerados: number;
}
