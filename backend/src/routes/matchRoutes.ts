import { Router } from 'express';
import { getTeammateMatches } from '../controllers/matchController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

/**
 * @openapi
 * /matches/teammates:
 *   get:
 *     summary: Get recommended teammate matches
 *     tags: [Matching]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/teammates', authenticateToken, getTeammateMatches);

export default router;
