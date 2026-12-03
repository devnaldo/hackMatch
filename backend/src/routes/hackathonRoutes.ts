import { Router } from 'express';
import { getHackathons, getHackathonById, registerForHackathon } from '../controllers/hackathonController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParam, paginationQuery } from '../validation/schemas';

const router = Router();

router.get('/', validate({ query: paginationQuery }), getHackathons);
router.get('/:id', validate({ params: idParam }), getHackathonById);
router.post('/:id/register', authenticateToken, validate({ params: idParam }), registerForHackathon);

export default router;
