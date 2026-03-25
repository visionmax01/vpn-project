import Constants from 'expo-constants';

const baseUrl =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra && Constants.expoConfig.extra.apiUrl) ||
  'http://localhost:3000';

export function getBaseUrl() {
  return baseUrl.replace(/\/$/, '');
}

/**
 * @param {string} path
 * @param {RequestInit & { token?: string | null }} [options]
 */
export async function apiRequest(path, options = {}) {
  const url = `${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }
  const { token, ...rest } = options;
  const res = await fetch(url, { ...rest, headers });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const err = new Error((data && data.error) || res.statusText || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
