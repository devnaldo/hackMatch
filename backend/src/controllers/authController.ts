import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db';
import { cache } from '../config/cache';
import { formatUserDetail } from '../utils/formatters';
import { userDetailSelect } from '../utils/queries';
import { normalizeSkills } from '../utils/skills';
import { AuthRequest } from '../middleware/auth';

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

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

function signToken(user: { id: string; email: string; role: string }) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function register(req: Request, res: Response) {
  try {
    const { name, email, password, college, branch, bio, skills, experience, githubUrl, linkedinUrl, portfolioUrl } = req.body;

    const normalized = normalizeSkills(skills);
    if (normalized.error) {
      return res.status(400).json({ success: false, data: null, message: normalized.error });
    }

    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'A user with this email address already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        college,
        branch: branch || '',
        bio: bio || '',
        skills: JSON.stringify(normalized.skills),
        experience: experience || 'beginner',
        githubUrl: githubUrl || '',
        linkedinUrl: linkedinUrl || '',
        portfolioUrl: portfolioUrl || '',
        profilePicture: '',
        hasAvatar: false,
      },
      select: { ...userDetailSelect, role: true },
    });

    await cache.delPattern('users_query');

    return res.status(201).json({
      success: true,
      data: {
        token: signToken(user),
        user: formatUserDetail(user, true),
      },
      message: 'User registered successfully.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Registration failed.' });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { ...userDetailSelect, password: true, isBanned: true, role: true },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Invalid email or password.',
      });
    }

    if (user.isBanned) {
      return res.status(403).json({
        success: false,
        data: null,
        message: 'This account is suspended.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        token: signToken(user),
        user: formatUserDetail(user, true),
      },
      message: 'Login successful.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Login failed.' });
  }
}

export async function getCurrentUser(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: userDetailSelect });
    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      data: formatUserDetail(user, true),
      message: 'User profile retrieved successfully.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to retrieve profile.' });
  }
}
