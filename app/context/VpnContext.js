import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.js';
import * as vpnApi from '../services/vpnService.js';

const VpnContext = createContext(null);

export function VpnProvider({ children }) {
  const { token } = useAuth();
  const [servers, setServers] = useState([]);
  const [selectedServerId, setSelectedServerId] = useState(null);
  const [configText, setConfigText] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(false);

  const refreshServers = useCallback(async () => {
    if (!token) return;
    const data = await vpnApi.fetchServers(token);
    setServers(data.servers || []);
    setSelectedServerId((prev) => prev || data.servers?.[0]?.id || null);
  }, [token]);

  const refreshUsage = useCallback(async () => {
    if (!token) return;
    const data = await vpnApi.fetchUsage(token);
    setUsage(data);
  }, [token]);

  const connect = useCallback(
    async (serverId) => {
      if (!token) throw new Error('Not signed in');
      setLoading(true);
      try {
        const res = await vpnApi.connectVpn(token, serverId || selectedServerId);
        setConfigText(res.config);
        setSessionId(res.sessionId);
        await refreshUsage();
        return res;
      } finally {
        setLoading(false);
      }
    },
    [token, selectedServerId, refreshUsage]
  );

  const disconnect = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      await vpnApi.disconnectVpn(token);
      setConfigText(null);
      setSessionId(null);
      await refreshUsage();
    } finally {
      setLoading(false);
    }
  }, [token, refreshUsage]);

  const value = useMemo(
    () => ({
      servers,
      selectedServerId,
      setSelectedServerId,
      configText,
      sessionId,
      usage,
      loading,
      refreshServers,
      refreshUsage,
      connect,
      disconnect,
    }),
    [
      servers,
      selectedServerId,
      configText,
      sessionId,
      usage,
      loading,
      refreshServers,
      refreshUsage,
      connect,
      disconnect,
    ]
  );

  return <VpnContext.Provider value={value}>{children}</VpnContext.Provider>;
}

export function useVpn() {
  const ctx = useContext(VpnContext);
  if (!ctx) throw new Error('useVpn must be used within VpnProvider');
  return ctx;
}
