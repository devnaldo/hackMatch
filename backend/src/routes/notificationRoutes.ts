import { Router } from 'express';
import { getUserNotifications, markAsRead, markAllAsRead } from '../controllers/notificationController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParam } from '../validation/schemas';

const router = Router();

/**
 * @openapi
 * /notifications:
 *   get:
 *     summary: List notifications for the current user
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/', authenticateToken, getUserNotifications);

/**
 * @openapi
 * /notifications/read-all:
 *   put:
 *     summary: Mark all notifications as read
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/read-all', authenticateToken, markAllAsRead);

/**
 * @openapi
 * /notifications/{id}/read:
 *   put:
 *     summary: Mark a single notification as read
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/:id/read', authenticateToken, validate({ params: idParam }), markAsRead);

export default router;
