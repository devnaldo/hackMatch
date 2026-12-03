import { Router } from 'express';
import { getUsers, getUserById, lookupUserByEmail, updateProfile } from '../controllers/userController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParam, paginationQuery, updateProfileSchema } from '../validation/schemas';

const router = Router();

/**
 * @openapi
 * /users:
 *   get:
 *     summary: List users with pagination and filters
 *     tags: [Users]
 */
router.get('/', validate({ query: paginationQuery }), getUsers);

/**
 * @openapi
 * /users/lookup:
 *   get:
 *     summary: Look up a user by email (authenticated, used for invitations)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/lookup', authenticateToken, lookupUserByEmail);

/**
 * @openapi
 * /users/profile:
 *   put:
 *     summary: Update the authenticated user's profile
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/profile', authenticateToken, validate({ body: updateProfileSchema }), updateProfile);

/**
 * @openapi
 * /users/{id}:
 *   get:
 *     summary: Get a public user profile
 *     tags: [Users]
 */
router.get('/:id', validate({ params: idParam }), getUserById);

export default router;
