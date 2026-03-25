import { Router } from 'express';
import { connectVpn, disconnectVpn, usage } from '../controllers/vpnController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

export const vpnRouter = Router();

vpnRouter.post('/connect', requireAuth, connectVpn);
vpnRouter.post('/disconnect', requireAuth, disconnectVpn);
vpnRouter.get('/usage', requireAuth, usage);
