import { Router } from 'express';
import { getProjectIdeas, createProjectIdea, upvoteIdea, deleteProjectIdea } from '../controllers/ideaController';
import { authenticateToken } from '../middleware/auth';
import { writeRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { createIdeaSchema, idParam } from '../validation/schemas';

const router = Router();

/**
 * @openapi
 * /ideas:
 *   get:
 *     summary: List project ideas
 *     tags: [Ideas]
 *   post:
 *     summary: Submit a project idea
 *     tags: [Ideas]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/', getProjectIdeas);
router.post('/', authenticateToken, writeRateLimiter, validate({ body: createIdeaSchema }), createProjectIdea);

/**
 * @openapi
 * /ideas/{id}/like:
 *   post:
 *     summary: Toggle an upvote on a project idea
 *     tags: [Ideas]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/like', authenticateToken, validate({ params: idParam }), upvoteIdea);

/**
 * @openapi
 * /ideas/{id}:
 *   delete:
 *     summary: Delete a project idea (author/admin)
 *     tags: [Ideas]
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/:id', authenticateToken, validate({ params: idParam }), deleteProjectIdea);

export default router;
