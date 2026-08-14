import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import * as ventas from './ventas.controller';

const router = Router();

// Admin y Recepción pueden registrar y ver ventas
router.get('/', asyncHandler(ventas.list));
router.get('/:id', asyncHandler(ventas.getById));
router.post('/', asyncHandler(ventas.create));
router.post('/:id/anular', asyncHandler(ventas.anular));

export default router;
