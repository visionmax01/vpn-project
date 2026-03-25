import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { apiRequest } from './api.js';

const TOKEN_KEY = 'vpn_jwt';

export function configureGoogleSignIn(webClientId) {
  GoogleSignin.configure({
    webClientId,
    offlineAccess: false,
  });
}

export async function signInWithGoogle() {
  if (Platform.OS === 'android') {
    await GoogleSignin.hasPlayServices?.({ showPlayServicesUpdateDialog: true }).catch(() => {});
  }
  await GoogleSignin.signIn();
  const tokens = await GoogleSignin.getTokens();
  const idToken = tokens.idToken;
  if (!idToken) {
    throw new Error('No idToken — set extra.googleWebClientId (Web client) in Firebase console');
  }
  const backend = await apiRequest('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
  if (!backend?.token) throw new Error('No token from API');
  await SecureStore.setItemAsync(TOKEN_KEY, backend.token);
  return { token: backend.token, user: backend.user };
}

export async function loadStoredToken() {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function fetchProfile(token) {
  return apiRequest('/api/auth/me', { token, method: 'GET' });
}

export async function clearToken() {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    /* ignore */
  }
  try {
    await GoogleSignin.signOut();
  } catch {
    /* ignore */
  }
}

export { TOKEN_KEY, statusCodes };
