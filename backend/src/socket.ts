import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { prisma } from './config/db';
import { parseCorsOrigins } from './config/cors';
import { verifyToken } from './middleware/auth';
import { getTeamForMember, sendChatMessage } from './services/chatService';
import { setRealtimeEmitter, teamRoom, userRoom } from './services/realtime';

interface JoinPayload {
  teamId?: string;
}

interface MessagePayload {
  teamId?: string;
  content?: string;
}

type Ack = (response: { ok: boolean; message?: unknown; code?: string; error?: string }) => void;

export function initSocket(server: HttpServer): Server {
  const io = new Server(server, {
    cors: {
      origin: parseCorsOrigins(process.env.CLIENT_URL),
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  const activeChats = new Map<string, Set<string>>();

  const addActiveChat = (userId: string, teamId: string) => {
    const rooms = activeChats.get(userId) || new Set<string>();
    rooms.add(teamId);
    activeChats.set(userId, rooms);
  };

  const removeActiveChat = (userId: string, teamId: string) => {
    const rooms = activeChats.get(userId);
    if (!rooms) return;
    rooms.delete(teamId);
    if (rooms.size === 0) activeChats.delete(userId);
  };

  const clearActiveChats = (userId: string) => {
    activeChats.delete(userId);
  };

  setRealtimeEmitter({
    emitToUser: (userId, event, payload) => {
      io.to(userRoom(userId)).emit(event, payload);
    },
    emitToRoom: (room, event, payload) => {
      io.to(room).emit(event, payload);
    },
    isViewingChat: (userId, teamId) => activeChats.get(userId)?.has(teamId) ?? false,
    disconnectUser: (userId) => {
      io.in(userRoom(userId)).disconnectSockets(true);
    },
  });

  io.use(async (socket, next) => {
    const token = (socket.handshake.auth?.token as string | undefined)
      || (socket.handshake.query?.token as string | undefined);
    if (!token) return next(new Error('unauthorized'));

    const decoded = verifyToken(token);
    if (!decoded) return next(new Error('unauthorized'));

    try {
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: { id: true, isBanned: true },
      });
      if (!user || user.isBanned) return next(new Error('unauthorized'));
      socket.data.userId = user.id;
      socket.join(userRoom(user.id));
      return next();
    } catch {
      return next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;

    socket.on('chat:join', async (payload: JoinPayload, ack?: Ack) => {
      const teamId = payload?.teamId;
      if (!teamId) {
        ack?.({ ok: false, code: 'team_not_found', error: 'Team is required.' });
        return;
      }
      const { team, isMember } = await getTeamForMember(userId, teamId);
      if (!team || !isMember) {
        ack?.({ ok: false, code: 'not_member', error: 'Only team members can join this chat.' });
        return;
      }
      await socket.join(teamRoom(teamId));
      addActiveChat(userId, teamId);
      ack?.({ ok: true });
    });

    socket.on('chat:leave', (payload: JoinPayload) => {
      const teamId = payload?.teamId;
      if (!teamId) return;
      socket.leave(teamRoom(teamId));
      removeActiveChat(userId, teamId);
    });

    socket.on('chat:message', async (payload: MessagePayload, ack?: Ack) => {
      const teamId = payload?.teamId;
      if (!teamId) {
        ack?.({ ok: false, code: 'team_not_found', error: 'Team is required.' });
        return;
      }
      const result = await sendChatMessage(userId, teamId, payload?.content);
      if (!result.ok) {
        ack?.({ ok: false, code: result.code, error: result.error });
        socket.emit('chat:error', { teamId, code: result.code, error: result.error });
        return;
      }
      io.to(teamRoom(teamId)).emit('chat:new', { teamId, message: result.message });
      ack?.({ ok: true, message: result.message });
    });

    socket.on('disconnect', () => {
      clearActiveChats(userId);
    });
  });

  return io;
}
