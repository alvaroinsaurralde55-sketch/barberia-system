import { Router } from 'express';
import { soloAdmin } from '../../middleware/roles';
import { asyncHandler } from '../../utils/asyncHandler';
import * as barberos from './barberos.controller';

const router = Router();

// Recepción solo puede ver barberos; admin administra
router.get('/', asyncHandler(barberos.list));
router.get('/:id', asyncHandler(barberos.getById));
router.post('/', soloAdmin, asyncHandler(barberos.create));
router.put('/:id', soloAdmin, asyncHandler(barberos.update));
router.patch('/:id/estado', soloAdmin, asyncHandler(barberos.setActivo));

export default router;
