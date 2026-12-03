import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { parseCorsOrigins } from '../config/cors';
import { prisma } from '../config/db';

interface SocketUser {
  id: string;
  role: string;
}

export class SocketService {
  private static io: SocketIOServer | null = null;

  static init(server: HttpServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: parseCorsOrigins(process.env.CLIENT_URL),
        methods: ['GET', 'POST'],
      },
      path: '/socket.io',
    });

    this.io.use((socket: Socket, next) => {
      const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.split(' ')[1];
      if (!token) {
        return next(new Error('Authentication required.'));
      }

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as SocketUser;
        socket.data.user = decoded;
        next();
      } catch {
        next(new Error('Invalid or expired token.'));
      }
    });

    this.io.on('connection', (socket: Socket) => {
      const user = socket.data.user as SocketUser;

      socket.join(`user_${user.id}`);

      socket.on('join_room', () => {
        // Users are always placed in their own room on connect.
        socket.join(`user_${user.id}`);
      });

      socket.on('join_team', async (data: { teamId?: string }) => {
        if (!data?.teamId) return;

        const membership = await prisma.teamMember.findFirst({
          where: { teamId: data.teamId, userId: user.id },
        });

        const isPrivileged = membership || user.role === 'admin';
        if (isPrivileged) {
          socket.join(`team_${data.teamId}`);
        }
      });

      socket.on('leave_team', (data: { teamId?: string }) => {
        if (data?.teamId) {
          socket.leave(`team_${data.teamId}`);
        }
      });

      socket.on('user_typing', (data: { teamId?: string; isTyping?: boolean; userName?: string }) => {
        if (!data?.teamId) return;
        socket.to(`team_${data.teamId}`).emit('typing_indicator', {
          userId: user.id,
          userName: data.userName,
          isTyping: Boolean(data.isTyping),
        });
      });
    });

    return this.io;
  }

  static sendNotificationToUser(userId: string, notification: unknown) {
    if (this.io) {
      this.io.to(`user_${userId}`).emit('receive_notification', notification);
    }
  }

  static sendMessageToTeam(teamId: string, message: unknown) {
    if (this.io) {
      this.io.to(`team_${teamId}`).emit('receive_message', message);
    }
  }

  static sendBadgeUpdate(userId: string) {
    if (this.io) {
      this.io.to(`user_${userId}`).emit('badge_update', { userId });
    }
  }
}
