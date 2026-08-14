import { Router } from 'express';
import { soloAdmin } from '../../middleware/roles';
import { asyncHandler } from '../../utils/asyncHandler';
import * as servicios from './servicios.controller';

const router = Router();

// Recepción solo puede ver servicios; admin administra
router.get('/', asyncHandler(servicios.list));
router.get('/:id', asyncHandler(servicios.getById));
router.post('/', soloAdmin, asyncHandler(servicios.create));
router.put('/:id', soloAdmin, asyncHandler(servicios.update));
router.patch('/:id/estado', soloAdmin, asyncHandler(servicios.setActivo));

export default router;
