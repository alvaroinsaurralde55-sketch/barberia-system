import { Router } from 'express';
import { soloAdmin } from '../../middleware/roles';
import { asyncHandler } from '../../utils/asyncHandler';
import * as clientes from './clientes.controller';

const router = Router();

// Admin y Recepción pueden administrar clientes
router.get('/', asyncHandler(clientes.list));
router.get('/:id', asyncHandler(clientes.getById));
router.post('/', asyncHandler(clientes.create));
router.put('/:id', asyncHandler(clientes.update));
router.patch('/:id/estado', soloAdmin, asyncHandler(clientes.setActivo));

export default router;
