import { Router } from 'express';
import { soloAdmin } from '../../middleware/roles';
import { asyncHandler } from '../../utils/asyncHandler';
import * as productos from './productos.controller';

const router = Router();

router.get('/', asyncHandler(productos.list));
router.post('/', soloAdmin, asyncHandler(productos.create));
router.put('/:id', soloAdmin, asyncHandler(productos.update));
router.patch('/:id/estado', soloAdmin, asyncHandler(productos.setActivo));

export default router;
