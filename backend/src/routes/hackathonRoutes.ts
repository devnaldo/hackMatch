import { Router } from 'express';
import {
  getHackathons,
  getHackathonById,
  getUpcomingHackathons,
  getHackathonCities,
  getNews,
  registerForHackathon,
} from '../controllers/hackathonController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParam, paginationQuery, publicHackathonQuery } from '../validation/schemas';

const router = Router();

router.get('/upcoming', validate({ query: publicHackathonQuery }), getUpcomingHackathons);
router.get('/cities', getHackathonCities);
router.get('/news', getNews);
router.get('/', authenticateToken, validate({ query: paginationQuery }), getHackathons);
router.get('/:id', authenticateToken, validate({ params: idParam }), getHackathonById);
router.post('/:id/register', authenticateToken, validate({ params: idParam }), registerForHackathon);

export default router;
