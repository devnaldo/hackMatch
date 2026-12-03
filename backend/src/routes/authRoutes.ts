import { Router } from 'express';
import { register, login, getCurrentUser, changePassword } from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { loginSchema, registerSchema, changePasswordSchema } from '../validation/schemas';

const router = Router();

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     responses:
 *       201: { description: Registered }
 */
router.post('/register', authRateLimiter, validate({ body: registerSchema }), register);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Authenticate and receive a JWT
 *     tags: [Auth]
 *     responses:
 *       200: { description: Logged in }
 */
router.post('/login', authRateLimiter, validate({ body: loginSchema }), login);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Get the authenticated user
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/me', authenticateToken, getCurrentUser);

/**
 * @openapi
 * /auth/password:
 *   put:
 *     summary: Change the authenticated user's password
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/password', authenticateToken, validate({ body: changePasswordSchema }), changePassword);

export default router;
