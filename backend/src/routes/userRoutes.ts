import { Router } from 'express';
import { getUsers, getUserById, getAvatar, updateProfile } from '../controllers/userController';
import { followUser, unfollowUser, getFollowers, getFollowing } from '../controllers/followController';
import { authenticateToken } from '../middleware/auth';
import { writeRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { followListQuery, idParam, paginationQuery, updateProfileSchema } from '../validation/schemas';

const router = Router();

router.get('/', authenticateToken, validate({ query: paginationQuery }), getUsers);
router.put('/profile', authenticateToken, validate({ body: updateProfileSchema }), updateProfile);
router.post('/:id/follow', authenticateToken, writeRateLimiter, validate({ params: idParam }), followUser);
router.delete('/:id/follow', authenticateToken, writeRateLimiter, validate({ params: idParam }), unfollowUser);
router.get('/:id/followers', authenticateToken, validate({ params: idParam, query: followListQuery }), getFollowers);
router.get('/:id/following', authenticateToken, validate({ params: idParam, query: followListQuery }), getFollowing);
router.get('/:id/avatar', authenticateToken, validate({ params: idParam }), getAvatar);
router.get('/:id', authenticateToken, validate({ params: idParam }), getUserById);

export default router;
