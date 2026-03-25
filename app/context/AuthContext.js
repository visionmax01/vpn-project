import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Constants from 'expo-constants';
import * as authService from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const webClientId = Constants.expoConfig?.extra?.googleWebClientId;
    if (webClientId) {
      authService.configureGoogleSignIn(webClientId);
    }
    (async () => {
      const t = await authService.loadStoredToken();
      setToken(t);
      if (t) {
        try {
          const profile = await authService.fetchProfile(t);
          setUser(profile.user);
        } catch {
          await authService.clearToken();
          setToken(null);
        }
      }
      setReady(true);
    })();
  }, []);

  const signIn = useCallback(async () => {
    const webClientId = Constants.expoConfig?.extra?.googleWebClientId;
    if (!webClientId) {
      throw new Error('Set extra.googleWebClientId in app.json (Firebase Web client ID)');
    }
    authService.configureGoogleSignIn(webClientId);
    const { token: t, user: u } = await authService.signInWithGoogle();
    setToken(t);
    setUser(u);
    return u;
  }, []);

  const signOut = useCallback(async () => {
    await authService.clearToken();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      ready,
      signedIn: Boolean(token),
      signIn,
      signOut,
    }),
    [token, user, ready, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
