import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { getDashboard } from './dashboard.controller';

const router = Router();

router.get('/', asyncHandler(getDashboard));

export default router;
