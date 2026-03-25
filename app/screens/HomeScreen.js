import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext.js';
import { useVpn } from '../context/VpnContext.js';

export default function HomeScreen({ onServers, onConnect, onUsage }) {
  const { signOut, user } = useAuth();
  const { refreshServers, refreshUsage } = useVpn();

  useEffect(() => {
    refreshServers().catch(() => {});
    refreshUsage().catch(() => {});
  }, [refreshServers, refreshUsage]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.hi}>Hello{user?.name ? `, ${user.name}` : ''}</Text>
      <Text style={styles.email}>{user?.email || ''}</Text>

      <Pressable style={styles.card} onPress={onServers}>
        <Text style={styles.cardTitle}>Servers</Text>
        <Text style={styles.cardSub}>Choose region</Text>
      </Pressable>

      <Pressable style={styles.card} onPress={onConnect}>
        <Text style={styles.cardTitle}>Connect</Text>
        <Text style={styles.cardSub}>QR + WireGuard config</Text>
      </Pressable>

      <Pressable style={styles.card} onPress={onUsage}>
        <Text style={styles.cardTitle}>Usage</Text>
        <Text style={styles.cardSub}>Bytes and sessions</Text>
      </Pressable>

      <Pressable style={styles.outline} onPress={signOut}>
        <Text style={styles.outlineText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, backgroundColor: '#0b1220' },
  hi: { color: '#e8eefc', fontSize: 22, fontWeight: '700', marginTop: 24 },
  email: { color: '#94a3b8', marginBottom: 24 },
  card: {
    backgroundColor: '#111827',
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  cardTitle: { color: '#f8fafc', fontSize: 18, fontWeight: '600' },
  cardSub: { color: '#94a3b8', marginTop: 4 },
  outline: { marginTop: 24, padding: 14, alignItems: 'center' },
  outlineText: { color: '#94a3b8' },
});
