import { Router } from 'express';
import { googleAuth } from '../controllers/authController.js';

export const authRouter = Router();

authRouter.post('/google', googleAuth);
