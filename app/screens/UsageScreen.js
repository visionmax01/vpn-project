import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, FlatList } from 'react-native';
import { useVpn } from '../context/VpnContext.js';

function formatBytes(n) {
  if (n == null || Number.isNaN(n)) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(i ? 1 : 0)} ${units[i]}`;
}

export default function UsageScreen({ onBack }) {
  const { usage, refreshUsage } = useVpn();

  useEffect(() => {
    refreshUsage().catch(() => {});
  }, [refreshUsage]);

  return (
    <View style={styles.wrap}>
      <Pressable onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backText}>‹ Back</Text>
      </Pressable>
      <Text style={styles.title}>Usage</Text>
      <Text style={styles.total}>Total (approx): {formatBytes(usage?.totalBytes)}</Text>
      {usage?.activeSession ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Active</Text>
          <Text style={styles.meta}>IP: {usage.activeSession.assignedIP}</Text>
          <Text style={styles.meta}>Bytes: {formatBytes(usage.activeSession.bytesUsed)}</Text>
        </View>
      ) : (
        <Text style={styles.muted}>No active VPN session</Text>
      )}
      <Text style={styles.sub}>Recent sessions</Text>
      <FlatList
        data={usage?.recent || []}
        keyExtractor={(item) => String(item.sessionId)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowTitle}>{item.status}</Text>
            <Text style={styles.meta}>{formatBytes(item.bytesUsed)}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.muted}>No history yet</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, backgroundColor: '#0b1220' },
  backBtn: { marginBottom: 8 },
  backText: { color: '#60a5fa', fontSize: 16 },
  title: { color: '#e8eefc', fontSize: 24, fontWeight: '700', marginBottom: 8 },
  total: { color: '#cbd5e1', marginBottom: 16 },
  card: {
    backgroundColor: '#111827',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 16,
  },
  cardTitle: { color: '#f8fafc', fontWeight: '600', marginBottom: 6 },
  meta: { color: '#94a3b8', fontSize: 13 },
  sub: { color: '#e2e8f0', fontWeight: '600', marginBottom: 8 },
  row: {
    padding: 12,
    backgroundColor: '#111827',
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  rowTitle: { color: '#f1f5f9', fontWeight: '600', textTransform: 'capitalize' },
  muted: { color: '#64748b' },
});
