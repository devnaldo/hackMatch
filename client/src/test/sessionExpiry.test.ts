import axios from 'axios';
import { beforeEach, describe, expect, it } from 'vitest';
import api from '../api';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

beforeEach(() => {
  localStorage.setItem('hackmatch_token', 'expired-token');
  window.history.replaceState({}, '', '/teams?skill=React');
  useToastStore.setState({ toasts: [] });
  useAuthStore.setState({
    token: 'expired-token',
    user: null,
    isAuthenticated: true,
    initialized: true,
    expiredPath: null,
  });
});

describe('session expiry', () => {
  it('clears auth once for concurrent 401s, shows one toast, and retains the return path', async () => {
    const previous = api.defaults.adapter;
    api.defaults.adapter = async (config) => {
      throw new axios.AxiosError('Unauthorized', 'ERR_BAD_RESPONSE', config, undefined, {
        data: {},
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      });
    };

    try {
      const results = await Promise.allSettled([api.get('/teams'), api.get('/users')]);
      expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected']);
      expect(localStorage.getItem('hackmatch_token')).toBeNull();
      expect(useAuthStore.getState().expiredPath).toBe('/teams?skill=React');
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      expect(useToastStore.getState().toasts).toHaveLength(1);
      expect(useToastStore.getState().toasts[0].message).toBe('Session expired, please sign in again');
      expect(window.location.pathname).toBe('/teams');
    } finally {
      api.defaults.adapter = previous;
    }
  });
});
