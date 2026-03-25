import { apiRequest } from './api.js';

export function fetchServers(token) {
  return apiRequest('/api/servers', { token, method: 'GET' });
}

export function connectVpn(token, serverId) {
  return apiRequest('/api/vpn/connect', {
    method: 'POST',
    token,
    body: JSON.stringify(serverId ? { serverId } : {}),
  });
}

export function disconnectVpn(token) {
  return apiRequest('/api/vpn/disconnect', {
    method: 'POST',
    token,
    body: JSON.stringify({}),
  });
}

export function fetchUsage(token) {
  return apiRequest('/api/vpn/usage', { token, method: 'GET' });
}
