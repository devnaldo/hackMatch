import { Router } from 'express';
import { createRequest, getUserRequests, getTeamRequests, getMyTeamRequest, respondToRequest } from '../controllers/requestController';
import { authenticateToken } from '../middleware/auth';
import { writeRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { createRequestSchema, idParam, listRequestsQuery, respondRequestSchema, teamIdOnlyParam } from '../validation/schemas';

const router = Router();

router.get('/', authenticateToken, validate({ query: listRequestsQuery }), getUserRequests);
router.post('/', authenticateToken, writeRateLimiter, validate({ body: createRequestSchema }), createRequest);
router.get('/team/:teamId/mine', authenticateToken, validate({ params: teamIdOnlyParam }), getMyTeamRequest);
router.get('/team/:teamId', authenticateToken, validate({ params: teamIdOnlyParam }), getTeamRequests);
router.put('/:id/respond', authenticateToken, validate({ params: idParam, body: respondRequestSchema }), respondToRequest);

export default router;
