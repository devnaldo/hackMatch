import axios, { AxiosRequestConfig } from 'axios';
import { useServerStore } from '../store/serverStore';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : window.location.origin);

const requestCache = new Map<string, { data: unknown; expires: number }>();

interface CacheableConfig extends AxiosRequestConfig {
  cacheTtl?: number;
}

function cacheKey(config: AxiosRequestConfig): string {
  const token = localStorage.getItem('hackmatch_token') || 'anon';
  const params = config.params
    ? JSON.stringify(
        Object.keys(config.params)
          .sort()
          .map((key) => [key, (config.params as Record<string, unknown>)[key]])
      )
    : '';
  return `${config.method}|${config.url}|${params}|${token}`;
}

export function clearApiCache() {
  requestCache.clear();
}

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hackmatch_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Serve fresh GET responses from a short-lived in-memory cache
api.interceptors.request.use(
  (config) => {
    const cacheable = config as CacheableConfig;
    if (config.method === 'get' && cacheable.cacheTtl) {
      const key = cacheKey(config);
      const entry = requestCache.get(key);
      if (entry && entry.expires > Date.now()) {
        return Promise.reject({
          cached: true,
          config,
          response: { data: entry.data, status: 200, statusText: 'OK', headers: {}, config },
        });
      }
      requestCache.delete(key);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Detect cold starts / sleeping backends and surface a waking state
api.interceptors.response.use(
  (response) => {
    const config = response.config as CacheableConfig;
    if (config.method !== 'get') {
      clearApiCache();
    } else if (config.cacheTtl) {
      requestCache.set(cacheKey(config), { data: response.data, expires: Date.now() + config.cacheTtl });
    }

    if (useServerStore.getState().waking) {
      useServerStore.getState().setWaking(false);
    }
    return response;
  },
  (error) => {
    if (error?.cached) {
      return Promise.resolve(error.response);
    }

    const status = error.response?.status;
    const looksLikeColdStart = !error.response || status === 502 || status === 503 || status === 504;

    if (looksLikeColdStart) {
      useServerStore.getState().setWaking(true);
    }

    if (status === 401) {
      localStorage.removeItem('hackmatch_token');
      clearApiCache();
      if (
        !window.location.pathname.startsWith('/login') &&
        !window.location.pathname.startsWith('/register') &&
        window.location.pathname !== '/'
      ) {
        const next = encodeURIComponent(`${window.location.pathname}${window.location.search}`);
        window.location.href = `/login?expired=true&next=${next}`;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
