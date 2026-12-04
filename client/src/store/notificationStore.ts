import { create } from 'zustand';
import type { Socket } from 'socket.io-client';
import api from '../api';
import { connectSocket } from '../lib/socket';
import { ApiResponse, NotificationItem } from '../types';

const POLL_INTERVAL_MS = 45000;
const LATEST_LIMIT = 20;

let pollTimer: ReturnType<typeof setInterval> | null = null;
let boundSocket: Socket | null = null;

interface NotificationState {
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  loadedOnce: boolean;
  error: string;
  refresh: () => Promise<void>;
  fetchUnread: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  handleIncoming: (incoming: NotificationItem) => void;
  start: () => void;
  stop: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,
  loadedOnce: false,
  error: '',

  refresh: async () => {
    if (!localStorage.getItem('hackmatch_token')) return;
    if (!get().loadedOnce) set({ loading: true });
    try {
      const response = await api.get<ApiResponse<{ notifications: NotificationItem[]; unreadCount: number }>>(
        '/notifications',
        { params: { page: 1, limit: LATEST_LIMIT } }
      );
      set({
        notifications: response.data.data.notifications,
        unreadCount: response.data.data.unreadCount,
        loading: false,
        loadedOnce: true,
        error: '',
      });
    } catch {
      set({ loading: false, error: 'Could not load notifications.' });
    }
  },

  fetchUnread: async () => {
    if (!localStorage.getItem('hackmatch_token')) return;
    try {
      const response = await api.get<ApiResponse<{ unreadCount: number }>>('/notifications/unread-count');
      set({ unreadCount: response.data.data.unreadCount });
    } catch {
      // Keep the last known value; the next poll will reconcile it.
    }
  },

  markRead: async (id) => {
    const target = get().notifications.find((notification) => notification._id === id);
    const wasUnread = Boolean(target && !target.isRead);
    set((state) => ({
      notifications: state.notifications.map((notification) =>
        notification._id === id ? { ...notification, isRead: true } : notification
      ),
      unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
    }));
    try {
      await api.put(`/notifications/${id}/read`);
    } catch {
      await get().refresh();
    }
  },

  markAllRead: async () => {
    set((state) => ({
      notifications: state.notifications.map((notification) => ({ ...notification, isRead: true })),
      unreadCount: 0,
    }));
    try {
      await api.put('/notifications/read-all');
    } catch {
      await get().refresh();
    }
  },

  handleIncoming: (incoming) => {
    set((state) => {
      const existing = state.notifications.find((notification) => notification._id === incoming._id);
      let unreadCount = state.unreadCount;
      if (!existing && !incoming.isRead) unreadCount += 1;
      if (existing && !existing.isRead && incoming.isRead) unreadCount = Math.max(0, unreadCount - 1);
      const rest = state.notifications.filter((notification) => notification._id !== incoming._id);
      return {
        notifications: [incoming, ...rest].slice(0, LATEST_LIMIT),
        unreadCount,
      };
    });
  },

  start: async () => {
    const socket = await connectSocket();
    if (!localStorage.getItem('hackmatch_token')) {
      return;
    }
    if (socket && boundSocket !== socket) {
      boundSocket = socket;
      socket.on('notification:new', (incoming: NotificationItem) => {
        get().handleIncoming(incoming);
      });
      socket.on('connect', () => {
        get().refresh();
      });
    }

    await get().refresh();

    if (!pollTimer) {
      pollTimer = setInterval(() => {
        void get().refresh();
      }, POLL_INTERVAL_MS);
    }
  },

  stop: () => {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (boundSocket) {
      boundSocket.off('notification:new');
      boundSocket.off('connect');
      boundSocket = null;
    }
    set({ notifications: [], unreadCount: 0, loading: false, loadedOnce: false, error: '' });
  },
}));

export function startNotifications(): void {
  void useNotificationStore.getState().start();
}

export function stopNotifications(): void {
  useNotificationStore.getState().stop();
}
