import { Router } from 'express';
import { getTeams, getTeamById, createTeam, updateTeam, deleteTeam, leaveTeam } from '../controllers/teamController';
import { getMessages } from '../controllers/chatController';
import { authenticateToken } from '../middleware/auth';
import { writeRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { chatHistoryQuery, createTeamSchema, idParam, paginationQuery, updateTeamSchema } from '../validation/schemas';

const router = Router();

router.get('/', authenticateToken, validate({ query: paginationQuery }), getTeams);
router.post('/', authenticateToken, writeRateLimiter, validate({ body: createTeamSchema }), createTeam);
router.get('/:id/messages', authenticateToken, validate({ params: idParam, query: chatHistoryQuery }), getMessages);
router.get('/:id', authenticateToken, validate({ params: idParam }), getTeamById);
router.put('/:id', authenticateToken, validate({ params: idParam, body: updateTeamSchema }), updateTeam);
router.delete('/:id/leave', authenticateToken, writeRateLimiter, validate({ params: idParam }), leaveTeam);
router.delete('/:id', authenticateToken, validate({ params: idParam }), deleteTeam);

export default router;
