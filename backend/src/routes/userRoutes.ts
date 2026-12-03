import { Router } from 'express';
import { getUsers, getUserById, getAvatar, updateProfile } from '../controllers/userController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParam, paginationQuery, updateProfileSchema } from '../validation/schemas';

const router = Router();

router.get('/', validate({ query: paginationQuery }), getUsers);
router.put('/profile', authenticateToken, validate({ body: updateProfileSchema }), updateProfile);
router.get('/:id/avatar', validate({ params: idParam }), getAvatar);
router.get('/:id', validate({ params: idParam }), getUserById);

export default router;
