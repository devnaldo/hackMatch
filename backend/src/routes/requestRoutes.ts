import { Router } from 'express';
import { createRequest, getUserRequests, getTeamRequests, respondToRequest } from '../controllers/requestController';
import { authenticateToken } from '../middleware/auth';
import { writeRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { createRequestSchema, idParam, respondRequestSchema, teamIdOnlyParam } from '../validation/schemas';

const router = Router();

/**
 * @openapi
 * /requests:
 *   get:
 *     summary: List join requests and invitations for the current user
 *     tags: [Requests]
 *     security: [{ bearerAuth: [] }]
 *   post:
 *     summary: Send a join request or invitation
 *     tags: [Requests]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/', authenticateToken, getUserRequests);
router.post('/', authenticateToken, writeRateLimiter, validate({ body: createRequestSchema }), createRequest);

/**
 * @openapi
 * /requests/team/{teamId}:
 *   get:
 *     summary: List pending requests for a team (leader/admin)
 *     tags: [Requests]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/team/:teamId', authenticateToken, validate({ params: teamIdOnlyParam }), getTeamRequests);

/**
 * @openapi
 * /requests/{id}/respond:
 *   put:
 *     summary: Accept or reject a request (recipient only)
 *     tags: [Requests]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/:id/respond', authenticateToken, validate({ params: idParam, body: respondRequestSchema }), respondToRequest);

export default router;
