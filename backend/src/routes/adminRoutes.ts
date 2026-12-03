import { Router } from 'express';
import { getAdminStats, getAdminUsers, toggleUserBan, deleteUser } from '../controllers/adminController';
import { authenticateToken, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { adminUsersQuery, idParam } from '../validation/schemas';

const router = Router();

router.use(authenticateToken, requireRole('admin'));

/**
 * @openapi
 * /admin/stats:
 *   get:
 *     summary: Platform statistics (admin only)
 *     tags: [Admin]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/stats', getAdminStats);

/**
 * @openapi
 * /admin/users:
 *   get:
 *     summary: List users with filters (admin only)
 *     tags: [Admin]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/users', validate({ query: adminUsersQuery }), getAdminUsers);

/**
 * @openapi
 * /admin/users/{id}/ban:
 *   put:
 *     summary: Ban or unban a user (admin only)
 *     tags: [Admin]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/users/:id/ban', validate({ params: idParam }), toggleUserBan);

/**
 * @openapi
 * /admin/users/{id}:
 *   delete:
 *     summary: Delete a user (admin only)
 *     tags: [Admin]
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/users/:id', validate({ params: idParam }), deleteUser);

export default router;
