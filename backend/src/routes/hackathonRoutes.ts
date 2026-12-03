import { Router } from 'express';
import { getHackathons, getHackathonById, registerForHackathon } from '../controllers/hackathonController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParam, paginationQuery } from '../validation/schemas';

const router = Router();

/**
 * @openapi
 * /hackathons:
 *   get:
 *     summary: List hackathons (search, mode, tag, upcoming filters)
 *     tags: [Hackathons]
 */
router.get('/', validate({ query: paginationQuery }), getHackathons);

/**
 * @openapi
 * /hackathons/{id}:
 *   get:
 *     summary: Get hackathon details
 *     tags: [Hackathons]
 */
router.get('/:id', validate({ params: idParam }), getHackathonById);

/**
 * @openapi
 * /hackathons/{id}/register:
 *   post:
 *     summary: Toggle registration for a hackathon
 *     tags: [Hackathons]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/register', authenticateToken, validate({ params: idParam }), registerForHackathon);

export default router;
