import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext.js';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const onLogin = async () => {
    setErr('');
    setBusy(true);
    try {
      await signIn();
    } catch (e) {
      setErr(e.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>VPN Client</Text>
      <Text style={styles.sub}>Sign in with Google to continue</Text>
      <Pressable style={[styles.btn, busy && styles.btnDisabled]} onPress={onLogin} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Continue with Google</Text>}
      </Pressable>
      {err ? <Text style={styles.err}>{err}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0b1220' },
  title: { color: '#e8eefc', fontSize: 28, fontWeight: '700', marginBottom: 8 },
  sub: { color: '#94a3b8', marginBottom: 28 },
  btn: { backgroundColor: '#3b82f6', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  btnDisabled: { opacity: 0.7 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  err: { color: '#f87171', marginTop: 16 },
});
