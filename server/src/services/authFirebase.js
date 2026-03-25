import admin from 'firebase-admin';
import { config } from '../config/index.js';

let app;

export function getFirebaseAdmin() {
  if (app) return app;
  if (!config.firebaseServiceAccountJson) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not set');
  }
  const cred = JSON.parse(config.firebaseServiceAccountJson);
  app = admin.initializeApp({
    credential: admin.credential.cert(cred),
  });
  return app;
}

export async function verifyGoogleIdToken(idToken) {
  getFirebaseAdmin();
  const decoded = await admin.auth().verifyIdToken(idToken);
  return {
    googleId: decoded.uid,
    email: decoded.email || '',
    name: decoded.name || '',
  };
}
