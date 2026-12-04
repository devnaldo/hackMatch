export interface RealtimeEmitter {
  emitToUser: (userId: string, event: string, payload: unknown) => void;
  emitToRoom: (room: string, event: string, payload: unknown) => void;
  isViewingChat: (userId: string, teamId: string) => boolean;
  disconnectUser?: (userId: string) => void;
}

let emitter: RealtimeEmitter | null = null;

export function setRealtimeEmitter(value: RealtimeEmitter | null): void {
  emitter = value;
}

export function teamRoom(teamId: string): string {
  return `team:${teamId}`;
}

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  emitter?.emitToUser(userId, event, payload);
}

export function emitToRoom(room: string, event: string, payload: unknown): void {
  emitter?.emitToRoom(room, event, payload);
}

export function isUserViewingChat(userId: string, teamId: string): boolean {
  return emitter?.isViewingChat(userId, teamId) ?? false;
}

export function disconnectUserSockets(userId: string): void {
  emitter?.disconnectUser?.(userId);
}
