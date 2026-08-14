import { Router } from 'express';
import { soloAdmin } from '../../middleware/roles';
import { asyncHandler } from '../../utils/asyncHandler';
import * as configuracion from './configuracion.controller';

const router = Router();

router.get('/', asyncHandler(configuracion.get));
router.put('/', soloAdmin, asyncHandler(configuracion.update));

export default router;
