import { create } from 'zustand';
import api, { clearApiCache } from '../api';
import { clearAvatarCache } from '../utils/avatarCache';
import { ApiResponse, User } from '../types';

export type ProfileUpdate = Partial<User> & { avatar?: string | null; password?: string };

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  initialized: boolean;
  loading: boolean;
  error: string | null;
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
      localStorage.removeItem('hackmatch_token');
      clearApiCache();
      clearAvatarCache();
      set({
        token: null,
        user: null,
        isAuthenticated: false,
        initialized: true,
        loading: false,
        error: 'Session expired. Please sign in again.',
      });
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
