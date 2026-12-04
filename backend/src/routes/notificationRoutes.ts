import { Router } from 'express';
import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../controllers/notificationController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParam, notificationListQuery } from '../validation/schemas';

const router = Router();

router.use(authenticateToken);

router.get('/', validate({ query: notificationListQuery }), getNotifications);
router.get('/unread-count', getUnreadCount);
router.put('/read-all', markAllNotificationsRead);
router.put('/:id/read', validate({ params: idParam }), markNotificationRead);

export default router;
