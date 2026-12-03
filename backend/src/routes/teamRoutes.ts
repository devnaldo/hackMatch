import { Router } from 'express';
import { getTeams, getTeamById, createTeam, updateTeam, deleteTeam } from '../controllers/teamController';
import { authenticateToken } from '../middleware/auth';
import { writeRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { createTeamSchema, idParam, paginationQuery, updateTeamSchema } from '../validation/schemas';

const router = Router();

router.get('/', authenticateToken, validate({ query: paginationQuery }), getTeams);
router.post('/', authenticateToken, writeRateLimiter, validate({ body: createTeamSchema }), createTeam);
router.get('/:id', authenticateToken, validate({ params: idParam }), getTeamById);
router.put('/:id', authenticateToken, validate({ params: idParam, body: updateTeamSchema }), updateTeam);
router.delete('/:id', authenticateToken, validate({ params: idParam }), deleteTeam);

export default router;
