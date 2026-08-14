import { Router } from 'express';
import clientesRoutes from './clientes/clientes.routes';
import barberosRoutes from './barberos/barberos.routes';
import serviciosRoutes from './servicios/servicios.routes';
import turnosRoutes from './turnos/turnos.routes';
import ventasRoutes from './ventas/ventas.routes';
import productosRoutes from './productos/productos.routes';
import dashboardRoutes from './dashboard/dashboard.routes';
import reportesRoutes from './reportes/reportes.routes';
import usuariosRoutes from './usuarios/usuarios.routes';
import configuracionRoutes from './configuracion/configuracion.routes';

const router = Router();

router.use('/clientes', clientesRoutes);
router.use('/barberos', barberosRoutes);
router.use('/servicios', serviciosRoutes);
router.use('/turnos', turnosRoutes);
router.use('/ventas', ventasRoutes);
router.use('/productos', productosRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reportes', reportesRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/configuracion', configuracionRoutes);

export default router;
