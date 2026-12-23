// Mobility 1 Partner API client: JSON over fetch, access + refresh tokens, one automatic refresh on 401.
// Set EXPO_PUBLIC_API_URL (e.g. http://192.168.1.20:3000) to use the real server; leave it empty for demo mode.
import { storage } from './storage';
import { demoRequest } from './demo';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');
export const LIVE = !!API_URL;

// Shown in the developer console when the app starts, to make the mode obvious.
if (typeof __DEV__ !== 'undefined' && __DEV__) {
  console.log(LIVE ? `[Mobility 1 Partner] Live mode: using the API at ${API_URL}` : '[Mobility 1 Partner] Demo mode: sample data, nothing is saved on a server (set EXPO_PUBLIC_API_URL in .env)');
}

const TOKENS_KEY = 'm1partner.tokens'; // separate from the customer app's login on the same browser
let tokens = null; // { accessToken, refreshToken }
let refreshing = null;
let onSignedOut = () => {};

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

// Nest errors look like { message: string | string[] }
const messageOf = (body, status) => {
  const m = body && body.message;
  if (Array.isArray(m)) return m[0];
  if (typeof m === 'string') return m;
  if (status === 0) return 'Can’t reach the server. Check your internet connection.';
  if (status === 429) return 'Too many attempts. Please wait a minute and try again.';
  return 'Something went wrong. Please try again.';
};

export const auth = {
  async load() {
    tokens = await storage.get(TOKENS_KEY);
    return !!tokens;
  },
  async save(next) {
    tokens = next ? { accessToken: next.accessToken, refreshToken: next.refreshToken } : null;
    await storage.set(TOKENS_KEY, tokens);
  },
  get refreshToken() {
    return tokens?.refreshToken;
  },
  onSignedOut(fn) {
    onSignedOut = fn;
  },
};

async function raw(method, path, body, accessToken) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : null),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : null),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(messageOf(null, 0), 0, null);
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) throw new ApiError(messageOf(data, res.status), res.status, data);
  return data;
}

async function refreshTokens() {
  if (!tokens?.refreshToken) throw new ApiError('Signed out', 401, null);
  // Share one refresh between parallel requests: the server rotates refresh tokens.
  refreshing =
    refreshing ||
    raw('POST', '/auth/refresh', { refreshToken: tokens.refreshToken })
      .then((t) => auth.save(t))
      .finally(() => {
        refreshing = null;
      });
  return refreshing;
}

export async function request(method, path, body) {
  if (!LIVE) {
    // Demo mode: sample data on the phone, no server.
    try {
      return await demoRequest(method, path, body);
    } catch (e) {
      throw new ApiError(e.message, e.status || 400, null);
    }
  }
  try {
    return await raw(method, path, body, tokens?.accessToken);
  } catch (e) {
    if (e.status !== 401 || !tokens?.refreshToken || path.startsWith('/auth/')) throw e;
    try {
      await refreshTokens();
    } catch {
      await auth.save(null);
      onSignedOut();
      throw new ApiError('Your session has ended. Please log in again.', 401, null);
    }
    return raw(method, path, body, tokens?.accessToken);
  }
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b = {}) => request('POST', p, b),
  patch: (p, b = {}) => request('PATCH', p, b),
  put: (p, b = {}) => request('PUT', p, b),
  del: (p) => request('DELETE', p),
};
