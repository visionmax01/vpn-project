import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

export function signUserToken(userId) {
  return jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: '7d' });
}

export function verifyUserToken(token) {
  return jwt.verify(token, config.jwtSecret);
}
