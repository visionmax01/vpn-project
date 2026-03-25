import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, FlatList } from 'react-native';
import { useVpn } from '../context/VpnContext.js';

export default function ServerScreen({ onBack }) {
  const { servers, selectedServerId, setSelectedServerId, refreshServers } = useVpn();

  useEffect(() => {
    refreshServers().catch(() => {});
  }, [refreshServers]);

  return (
    <View style={styles.wrap}>
      <Pressable onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backText}>‹ Back</Text>
      </Pressable>
      <Text style={styles.title}>Servers</Text>
      <FlatList
        data={servers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingVertical: 8 }}
        renderItem={({ item }) => {
          const active = item.id === selectedServerId;
          return (
            <Pressable
              style={[styles.row, active && styles.rowActive]}
              onPress={() => setSelectedServerId(item.id)}
            >
              <Text style={styles.flag}>{item.flag || '🌐'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  {item.country} · {item.host}:{item.port}
                </Text>
              </View>
              {active ? <Text style={styles.check}>✓</Text> : null}
            </Pressable>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>No servers. Check API and seed.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, backgroundColor: '#0b1220' },
  backBtn: { marginBottom: 8 },
  backText: { color: '#60a5fa', fontSize: 16 },
  title: { color: '#e8eefc', fontSize: 24, fontWeight: '700', marginBottom: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#111827',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  rowActive: { borderColor: '#3b82f6' },
  flag: { fontSize: 28, marginRight: 12 },
  name: { color: '#f8fafc', fontSize: 16, fontWeight: '600' },
  meta: { color: '#94a3b8', marginTop: 4, fontSize: 13 },
  check: { color: '#34d399', fontSize: 18, fontWeight: '700' },
  empty: { color: '#94a3b8', marginTop: 24 },
});
