import { Router } from 'express';
import { getTeams, getTeamById, createTeam, updateTeam, deleteTeam, joinTeam, leaveTeam, removeMember } from '../controllers/teamController';
import { authenticateToken } from '../middleware/auth';
import { writeRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { createTeamSchema, idParam, paginationQuery, teamMemberParams, updateTeamSchema } from '../validation/schemas';

const router = Router();

/**
 * @openapi
 * /teams:
 *   get:
 *     summary: List teams with pagination and filters
 *     tags: [Teams]
 *   post:
 *     summary: Create a team
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/', validate({ query: paginationQuery }), getTeams);
router.post('/', authenticateToken, writeRateLimiter, validate({ body: createTeamSchema }), createTeam);

/**
 * @openapi
 * /teams/{id}:
 *   get:
 *     summary: Get team details
 *     tags: [Teams]
 *   put:
 *     summary: Update a team (leader/admin)
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 *   delete:
 *     summary: Delete a team (leader/admin)
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:id', validate({ params: idParam }), getTeamById);
router.put('/:id', authenticateToken, validate({ params: idParam, body: updateTeamSchema }), updateTeam);
router.delete('/:id', authenticateToken, validate({ params: idParam }), deleteTeam);

/**
 * @openapi
 * /teams/{id}/join:
 *   post:
 *     summary: Join an open team directly
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/join', authenticateToken, writeRateLimiter, validate({ params: idParam }), joinTeam);

/**
 * @openapi
 * /teams/{id}/leave:
 *   post:
 *     summary: Leave a team
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/leave', authenticateToken, validate({ params: idParam }), leaveTeam);

/**
 * @openapi
 * /teams/{id}/members/{userId}:
 *   delete:
 *     summary: Remove a member (leader/admin)
 *     tags: [Teams]
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/:id/members/:userId', authenticateToken, validate({ params: teamMemberParams }), removeMember);

export default router;
