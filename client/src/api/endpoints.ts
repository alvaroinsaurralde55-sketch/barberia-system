import api from './client';
import type { Barbero, Cliente, Configuracion, DashboardData, Producto, ReporteBarbero, ReporteServicios, ReporteVentas, ReporteTurnos, Servicio, Turno, Usuario, Venta } from '../types';

// ===== Auth =====
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then((r) => {
      localStorage.setItem('accessToken', r.data.accessToken);
      return r.data.user;
    }),
  logout: () => api.post('/auth/logout').then(() => localStorage.removeItem('accessToken')),
  me: () => api.get('/auth/me').then((r) => r.data.user)
};

// ===== Dashboard =====
export const dashboardApi = {
  get: (): Promise<DashboardData> => api.get('/dashboard').then((r) => r.data)
};

// ===== Clientes =====
export interface ClienteDetalle extends Cliente {
  historialTurnos: Array<{ id: string; fecha: string; horaInicio: string; servicio: string; barbero: string; precio: number; estado: string }>;
  ventas: Array<{ id: string; total: number; formaPago: string; estado: string; fecha: string; items: number }>;
  totalGastado: number;
  serviciosRealizados: number;
}

export const clientesApi = {
  list: (params?: { q?: string; activo?: string }): Promise<Cliente[]> =>
    api.get('/clientes', { params }).then((r) => r.data),
  getById: (id: string): Promise<ClienteDetalle> =>
    api.get(`/clientes/${id}`).then((r) => r.data),
  create: (data: Partial<Cliente>): Promise<Cliente> => api.post('/clientes', data).then((r) => r.data),
  update: (id: string, data: Partial<Cliente>): Promise<Cliente> => api.put(`/clientes/${id}`, data).then((r) => r.data),
  setActivo: (id: string, activo: boolean): Promise<Cliente> => api.patch(`/clientes/${id}/estado`, { activo }).then((r) => r.data)
};

// ===== Barberos =====
export const barberosApi = {
  list: (params?: { q?: string; activo?: string }): Promise<Barbero[]> =>
    api.get('/barberos', { params }).then((r) => r.data),
  getById: (id: string): Promise<Barbero & { estadisticas: { turnosRealizados: number; serviciosRealizados: number; ingresosGenerados: number } }> =>
    api.get(`/barberos/${id}`).then((r) => r.data),
  create: (data: Partial<Barbero>): Promise<Barbero> => api.post('/barberos', data).then((r) => r.data),
  update: (id: string, data: Partial<Barbero>): Promise<Barbero> => api.put(`/barberos/${id}`, data).then((r) => r.data),
  setActivo: (id: string, activo: boolean): Promise<Barbero> => api.patch(`/barberos/${id}/estado`, { activo }).then((r) => r.data)
};

// ===== Servicios =====
export const serviciosApi = {
  list: (params?: { q?: string; activo?: string }): Promise<Servicio[]> =>
    api.get('/servicios', { params }).then((r) => r.data),
  create: (data: Partial<Servicio>): Promise<Servicio> => api.post('/servicios', data).then((r) => r.data),
  update: (id: string, data: Partial<Servicio>): Promise<Servicio> => api.put(`/servicios/${id}`, data).then((r) => r.data),
  setActivo: (id: string, activo: boolean): Promise<Servicio> => api.patch(`/servicios/${id}/estado`, { activo }).then((r) => r.data)
};

// ===== Turnos =====
export const turnosApi = {
  list: (params?: { desde?: string; hasta?: string; barberoId?: string; clienteId?: string; estado?: string }): Promise<Turno[]> =>
    api.get('/turnos', { params }).then((r) => r.data),
  getById: (id: string): Promise<Turno> => api.get(`/turnos/${id}`).then((r) => r.data),
  create: (data: Record<string, unknown>): Promise<Turno> => api.post('/turnos', data).then((r) => r.data),
  update: (id: string, data: Record<string, unknown>): Promise<Turno> => api.put(`/turnos/${id}`, data).then((r) => r.data),
  cambiarEstado: (id: string, estado: string): Promise<Turno> => api.patch(`/turnos/${id}/estado`, { estado }).then((r) => r.data),
  cancelar: (id: string): Promise<Turno> => api.post(`/turnos/${id}/cancelar`).then((r) => r.data)
};

// ===== Ventas =====
export const ventasApi = {
  list: (params?: { desde?: string; hasta?: string; clienteId?: string; formaPago?: string }): Promise<Venta[]> =>
    api.get('/ventas', { params }).then((r) => r.data),
  getById: (id: string): Promise<Venta> => api.get(`/ventas/${id}`).then((r) => r.data),
  create: (data: Record<string, unknown>): Promise<Venta> => api.post('/ventas', data).then((r) => r.data),
  anular: (id: string): Promise<Venta> => api.post(`/ventas/${id}/anular`).then((r) => r.data)
};

// ===== Productos =====
export const productosApi = {
  list: (params?: { q?: string; activo?: string; stockBajo?: string }): Promise<Producto[]> =>
    api.get('/productos', { params }).then((r) => r.data),
  create: (data: Partial<Producto>): Promise<Producto> => api.post('/productos', data).then((r) => r.data),
  update: (id: string, data: Partial<Producto>): Promise<Producto> => api.put(`/productos/${id}`, data).then((r) => r.data),
  setActivo: (id: string, activo: boolean): Promise<Producto> => api.patch(`/productos/${id}/estado`, { activo }).then((r) => r.data)
};

// ===== Reportes =====
export const reportesApi = {
  ventas: (params?: { periodo?: string; desde?: string; hasta?: string }): Promise<ReporteVentas> =>
    api.get('/reportes/ventas', { params }).then((r) => r.data),
  turnos: (params?: { desde?: string; hasta?: string }): Promise<ReporteTurnos> =>
    api.get('/reportes/turnos', { params }).then((r) => r.data),
  servicios: (params?: { desde?: string; hasta?: string }): Promise<ReporteServicios[]> =>
    api.get('/reportes/servicios', { params }).then((r) => r.data),
  barberos: (params?: { desde?: string; hasta?: string }): Promise<ReporteBarbero[]> =>
    api.get('/reportes/barberos', { params }).then((r) => r.data)
};

// ===== Usuarios =====
export const usuariosApi = {
  list: (): Promise<Usuario[]> => api.get('/usuarios').then((r) => r.data),
  create: (data: { nombre: string; email: string; password: string; rol: string }): Promise<Usuario> =>
    api.post('/usuarios', data).then((r) => r.data),
  update: (id: string, data: Partial<Usuario>): Promise<Usuario> => api.put(`/usuarios/${id}`, data).then((r) => r.data),
  setActivo: (id: string, activo: boolean): Promise<Usuario> => api.patch(`/usuarios/${id}/estado`, { activo }).then((r) => r.data),
  cambiarPassword: (id: string, data: { passwordActual: string; nuevaPassword: string }): Promise<{ message: string }> =>
    api.post(`/usuarios/${id}/password`, data).then((r) => r.data)
};

// ===== Configuración =====
export const configuracionApi = {
  get: (): Promise<Configuracion> => api.get('/configuracion').then((r) => r.data),
  update: (data: Partial<Configuracion>): Promise<Configuracion> => api.put('/configuracion', data).then((r) => r.data)
};
