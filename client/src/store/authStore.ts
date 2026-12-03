import { create } from 'zustand';
import api, { clearApiCache, setSessionExpiryHandler } from '../api';
import { clearAvatarCache } from '../utils/avatarCache';
import { toast } from './toastStore';
import { ApiResponse, User } from '../types';

export type ProfileUpdate = Partial<User> & { avatar?: string | null; password?: string };

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  initialized: boolean;
  loading: boolean;
  error: string | null;
  expiredPath: string | null;
  expireSession: () => void;
  login: (email: string, password: string) => Promise<boolean>;
  register: (data: ProfileUpdate) => Promise<boolean>;
  logout: () => void;
  fetchCurrentUser: () => Promise<void>;
  updateProfile: (data: ProfileUpdate) => Promise<boolean>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('hackmatch_token'),
  isAuthenticated: !!localStorage.getItem('hackmatch_token'),
  initialized: false,
  loading: false,
  error: null,
  expiredPath: null,

  expireSession: () => {
    if (!localStorage.getItem('hackmatch_token')) return;
    const path = `${window.location.pathname}${window.location.search}`;
    localStorage.removeItem('hackmatch_token');
    clearApiCache();
    clearAvatarCache();
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      initialized: true,
      loading: false,
      expiredPath: path.startsWith('/login') || path.startsWith('/register') ? '/dashboard' : path,
      error: null,
    });
    toast('Session expired, please sign in again', 'error');
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post<ApiResponse<{ token: string; user: User }>>('/auth/login', { email, password });
      const { token, user } = response.data.data;

      localStorage.setItem('hackmatch_token', token);
      set({
        token,
        user,
        isAuthenticated: true,
        initialized: true,
        loading: false,
        error: null,
        expiredPath: null,
      });
      return true;
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        'Login failed. Please check your credentials.';
      set({ loading: false, error: message });
      return false;
    }
  },

  register: async (registerData) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post<ApiResponse<{ token: string; user: User }>>('/auth/register', registerData);
      const { token, user } = response.data.data;

      localStorage.setItem('hackmatch_token', token);
      set({
        token,
        user,
        isAuthenticated: true,
        initialized: true,
        loading: false,
        error: null,
        expiredPath: null,
      });
      return true;
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Registration failed.';
      set({ loading: false, error: message });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('hackmatch_token');
    clearApiCache();
    clearAvatarCache();
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      initialized: true,
      loading: false,
      error: null,
      expiredPath: null,
    });
  },

  fetchCurrentUser: async () => {
    const token = localStorage.getItem('hackmatch_token');
    if (!token) {
      set({ isAuthenticated: false, user: null, initialized: true, loading: false });
      return;
    }

    set({ loading: true, error: null });
    try {
      const response = await api.get<ApiResponse<User>>('/auth/me');
      set({
        user: response.data.data,
        isAuthenticated: true,
        initialized: true,
        loading: false,
      });
    } catch {
      if (localStorage.getItem('hackmatch_token')) {
        set({
          user: null,
          isAuthenticated: false,
          loading: false,
          initialized: true,
          error: 'Could not verify your session. Please try again.',
        });
      }
    }
  },

  updateProfile: async (profileData) => {
    set({ loading: true, error: null });
    try {
      const response = await api.put<ApiResponse<User>>('/users/profile', profileData);
      set({
        user: response.data.data,
        loading: false,
        error: null,
      });
      return true;
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        'Failed to update profile.';
      set({ loading: false, error: message });
      return false;
    }
  },

  clearError: () => set({ error: null }),
}));

setSessionExpiryHandler(() => useAuthStore.getState().expireSession());
