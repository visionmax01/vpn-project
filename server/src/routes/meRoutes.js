import { Router } from 'express';
import { me } from '../controllers/meController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

export const meRouter = Router();

meRouter.get('/me', requireAuth, me);
