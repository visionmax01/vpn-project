import { Router } from 'express';
import { usageSync } from '../controllers/internalController.js';

export const internalRouter = Router();

internalRouter.post('/usage-sync', usageSync);
