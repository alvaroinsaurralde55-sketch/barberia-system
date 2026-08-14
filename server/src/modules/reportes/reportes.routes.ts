import { Router } from 'express';
import { soloAdmin } from '../../middleware/roles';
import { asyncHandler } from '../../utils/asyncHandler';
import * as reportes from './reportes.controller';

const router = Router();

// Solo admin puede ver reportes
router.get('/ventas', soloAdmin, asyncHandler(reportes.reporteVentas));
router.get('/turnos', soloAdmin, asyncHandler(reportes.reporteTurnos));
router.get('/servicios', soloAdmin, asyncHandler(reportes.reporteServicios));
router.get('/barberos', soloAdmin, asyncHandler(reportes.reporteBarberos));

export default router;
