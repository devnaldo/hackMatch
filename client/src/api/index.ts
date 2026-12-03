import axios from 'axios';
import { useServerStore } from '../store/serverStore';

export const API_BASE_URL = import.meta.env.VITE_API_URL || window.location.origin;

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 45000,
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

// Detect cold starts / sleeping backends and surface a waking state
api.interceptors.response.use(
  (response) => {
    if (useServerStore.getState().waking) {
      useServerStore.getState().setWaking(false);
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const looksLikeColdStart = !error.response || status === 502 || status === 503 || status === 504;

    if (looksLikeColdStart) {
      useServerStore.getState().setWaking(true);
    }

    if (status === 401) {
      localStorage.removeItem('hackmatch_token');
      if (
        !window.location.pathname.startsWith('/login') &&
        !window.location.pathname.startsWith('/register') &&
        window.location.pathname !== '/'
      ) {
        window.location.href = '/login?expired=true';
      }
    }

    return Promise.reject(error);
  }
);

export default api;
