import { Router } from 'express';
import { listServers } from '../controllers/serverController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

export const serverRouter = Router();

serverRouter.get('/', requireAuth, listServers);
