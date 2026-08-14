import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import * as turnos from './turnos.controller';

const router = Router();

// Admin y Recepción administran turnos
router.get('/', asyncHandler(turnos.list));
router.get('/:id', asyncHandler(turnos.getById));
router.post('/', asyncHandler(turnos.create));
router.put('/:id', asyncHandler(turnos.update));
router.patch('/:id/estado', asyncHandler(turnos.cambiarEstado));
router.post('/:id/cancelar', asyncHandler(turnos.cancelar));

export default router;
