import { Router } from 'express';
import { getTeamMessages, sendMessage } from '../controllers/messageController';
import { authenticateToken } from '../middleware/auth';
import { writeRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { sendMessageSchema, teamIdOnlyParam } from '../validation/schemas';

const router = Router();

/**
 * @openapi
 * /messages/team/{teamId}:
 *   get:
 *     summary: Get team chat history (members/admin only)
 *     tags: [Messages]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/team/:teamId', authenticateToken, validate({ params: teamIdOnlyParam }), getTeamMessages);

/**
 * @openapi
 * /messages:
 *   post:
 *     summary: Send a chat message (members/admin only)
 *     tags: [Messages]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/', authenticateToken, writeRateLimiter, validate({ body: sendMessageSchema }), sendMessage);

export default router;
