import { Response } from 'express';
import { prisma } from '../config/db';
import { formatNotification } from '../utils/formatters';
import { AuthRequest } from '../middleware/auth';

export async function getNotifications(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const page = Number((req.query as { page?: number }).page) || 1;
    const limit = Number((req.query as { limit?: number }).limit) || 20;

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.notification.count({ where: { userId } }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        notifications: notifications.map(formatNotification),
        unreadCount,
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
      },
      message: 'Notifications retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch notifications.' });
  }
}

export async function getUnreadCount(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }
    const unreadCount = await prisma.notification.count({ where: { userId, isRead: false } });
    return res.status(200).json({ success: true, data: { unreadCount }, message: 'Unread count retrieved.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to count notifications.' });
  }
}

export async function markNotificationRead(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const notification = await prisma.notification.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!notification) {
      return res.status(404).json({ success: false, data: null, message: 'Notification not found.' });
    }

    const updated = notification.isRead
      ? notification
      : await prisma.notification.update({ where: { id: notification.id }, data: { isRead: true } });

    return res.status(200).json({
      success: true,
      data: formatNotification(updated),
      message: 'Notification marked as read.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to update notification.' });
  }
}

export async function markAllNotificationsRead(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    return res.status(200).json({
      success: true,
      data: { updated: result.count, unreadCount: 0 },
      message: 'All notifications marked as read.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to update notifications.' });
  }
}
