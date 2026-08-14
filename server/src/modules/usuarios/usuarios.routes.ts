import { Router } from 'express';
import { soloAdmin } from '../../middleware/roles';
import { asyncHandler } from '../../utils/asyncHandler';
import * as usuarios from './usuarios.controller';

const router = Router();

// Solo admin administra usuarios
router.get('/', soloAdmin, asyncHandler(usuarios.list));
router.post('/', soloAdmin, asyncHandler(usuarios.create));
router.put('/:id', soloAdmin, asyncHandler(usuarios.update));
router.patch('/:id/estado', soloAdmin, asyncHandler(usuarios.setActivo));
router.post('/:id/password', asyncHandler(usuarios.cambiarPassword));

export default router;
