import type { Socket } from 'socket.io-client';
import { API_BASE_URL } from '../api';

let socket: Socket | null = null;
let connection: Promise<Socket | null> | null = null;

export function getSocket(): Socket | null {
  return socket;
}

/**
 * Load socket.io-client only after sign-in. The landing page and guest pages
 * stay small while authenticated pages get real-time updates.
 */
export async function connectSocket(): Promise<Socket | null> {
  const token = localStorage.getItem('hackmatch_token');
  if (!token) return null;
  if (socket) return socket;

  if (!connection) {
    connection = import('socket.io-client')
      .then(({ io }) => {
        socket = io(API_BASE_URL, {
          auth: { token },
          transports: ['websocket', 'polling'],
          autoConnect: true,
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
        });
        return socket;
      })
      .catch(() => null)
      .finally(() => {
        connection = null;
      });
  }

  return connection;
}

export function disconnectSocket(): void {
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
}
