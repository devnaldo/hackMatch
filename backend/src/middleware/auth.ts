import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set in production.');
    }
    return 'development_only_jwt_secret_change_me';
  }
  return secret;
}

export function verifyToken(token: string): AuthUser | null {
  try {
    return jwt.verify(token, getJwtSecret()) as AuthUser;
  } catch {
    return null;
  }
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, data: null, message: 'Access token required.' });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ success: false, data: null, message: 'Invalid or expired token.' });
  }

  req.user = decoded;
  return next();
}

/**
 * Admin privileges are always reloaded from Postgres. A stale JWT that still
 * says "admin" cannot keep access after a demotion, and a forged role claim is
 * never trusted.
 */
export async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: 'Authentication required.' });
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, role: true, isBanned: true },
    });

    if (!dbUser || dbUser.isBanned || dbUser.role !== 'admin') {
      return res.status(403).json({ success: false, data: null, message: 'Forbidden. Admin access required.' });
    }

    req.user = { id: dbUser.id, email: dbUser.email, role: dbUser.role };
    return next();
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Could not verify admin access.' });
  }
}

export function requireRole(role: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, data: null, message: 'Authentication required.' });
    }

    if (req.user.role !== role) {
      return res.status(403).json({ success: false, data: null, message: `Forbidden. Action requires ${role} privileges.` });
    }

    return next();
  };
}
