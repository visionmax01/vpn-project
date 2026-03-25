import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Share,
  Platform,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useVpn } from '../context/VpnContext.js';

export default function ConnectScreen({ onBack }) {
  const { connect, disconnect, loading, configText, sessionId, selectedServerId } = useVpn();
  const [err, setErr] = useState('');

  const onConnect = async () => {
    setErr('');
    try {
      await connect(selectedServerId);
    } catch (e) {
      setErr(e.message || 'Connect failed');
    }
  };

  const onDisconnect = async () => {
    setErr('');
    try {
      await disconnect();
    } catch (e) {
      setErr(e.message || 'Disconnect failed');
    }
  };

  const onShare = async () => {
    if (!configText) return;
    try {
      await Share.share({
        message: configText,
        title: 'WireGuard config',
      });
    } catch {
      /* ignore */
    }
  };

  return (
    <View style={styles.wrap}>
      <Pressable onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backText}>‹ Back</Text>
      </Pressable>
      <Text style={styles.title}>Connect</Text>
      <Text style={styles.hint}>
        MVP: scan the QR in the official WireGuard app, or share the config.
      </Text>

      <View style={styles.actions}>
        <Pressable style={styles.primary} onPress={onConnect} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Connect</Text>}
        </Pressable>
        <Pressable style={styles.secondary} onPress={onDisconnect} disabled={loading}>
          <Text style={styles.secondaryText}>Disconnect</Text>
        </Pressable>
        {configText ? (
          <Pressable style={styles.secondary} onPress={onShare}>
            <Text style={styles.secondaryText}>Share config</Text>
          </Pressable>
        ) : null}
      </View>

      {err ? <Text style={styles.err}>{err}</Text> : null}

      {sessionId ? <Text style={styles.meta}>Session: {sessionId}</Text> : null}

      {configText ? (
        <ScrollView style={styles.qrScroll} contentContainerStyle={styles.qrInner}>
          <View style={styles.qrBox}>
            <QRCode value={configText} size={220} backgroundColor="#fff" />
          </View>
          <Text style={styles.pre} selectable>
            {configText}
          </Text>
        </ScrollView>
      ) : (
        <Text style={styles.placeholder}>Connect to generate a QR code and config.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, backgroundColor: '#0b1220' },
  backBtn: { marginBottom: 8 },
  backText: { color: '#60a5fa', fontSize: 16 },
  title: { color: '#e8eefc', fontSize: 24, fontWeight: '700' },
  hint: { color: '#94a3b8', marginTop: 8, marginBottom: 16 },
  actions: { gap: 10 },
  primary: {
    backgroundColor: '#3b82f6',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  secondary: {
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#111827',
  },
  secondaryText: { color: '#e2e8f0', fontWeight: '600' },
  err: { color: '#f87171', marginTop: 12 },
  meta: { color: '#64748b', marginTop: 8, fontSize: 12 },
  qrScroll: { flex: 1, marginTop: 16 },
  qrInner: { paddingBottom: 32 },
  qrBox: { alignSelf: 'center', padding: 12, backgroundColor: '#fff', borderRadius: 12, marginBottom: 16 },
  pre: { color: '#cbd5e1', fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 11 },
  placeholder: { color: '#64748b', marginTop: 24 },
});
