import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/cache';
import { formatUserDetail, formatUserSummary } from '../utils/formatters';
import { AVATAR_MIME, parseAvatarDataUrl } from '../utils/avatar';
import { userDetailSelect, userSummarySelect } from '../utils/queries';
import { AuthRequest } from '../middleware/auth';

export async function getUsers(req: Request, res: Response) {
  try {
    const { search, skill, experience, available, page, limit } = req.query as unknown as {
      search?: string;
      skill?: string;
      experience?: string;
      available?: string;
      page: number;
      limit: number;
    };

    const cacheKey = `users_query:${search || ''}:${skill || ''}:${experience || ''}:${available || ''}:${page}:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const pageNum = page;
    const limitNum = limit;
    const skip = (pageNum - 1) * limitNum;

    const where: any = { isBanned: false };
    if (available === 'true') where.isAvailable = true;
    if (experience) where.experience = experience;
    if (skill) where.skills = { contains: skill, mode: 'insensitive' };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { college: { contains: search, mode: 'insensitive' } },
        { branch: { contains: search, mode: 'insensitive' } },
        { bio: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        select: userSummarySelect,
      }),
      prisma.user.count({ where }),
    ]);

    const payload = {
      success: true,
      data: {
        users: users.map(formatUserSummary),
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
        },
      },
      message: 'Users retrieved successfully.',
    };
    await cache.set(cacheKey, payload, 30);

    return res.status(200).json(payload);
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch users.' });
  }
}

export async function getUserById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id }, select: userDetailSelect });

    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      data: formatUserDetail(user),
      message: 'User details retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch user.' });
  }
}

export async function getAvatar(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id }, select: { avatar: true } });
    const buffer = parseAvatarDataUrl(user?.avatar);

    if (!buffer) {
      return res.status(404).json({ success: false, data: null, message: 'Avatar not found.' });
    }

    res.set({
      'Content-Type': AVATAR_MIME,
      'Content-Length': String(buffer.length),
      'Cache-Control': 'public, max-age=86400, immutable',
    });
    return res.status(200).send(buffer);
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch avatar.' });
  }
}

export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const { name, college, branch, bio, avatar, skills, experience, githubUrl, linkedinUrl, portfolioUrl, isAvailable } = req.body;

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (college !== undefined) dataToUpdate.college = college;
    if (branch !== undefined) dataToUpdate.branch = branch;
    if (bio !== undefined) dataToUpdate.bio = bio;
    if (skills !== undefined) dataToUpdate.skills = JSON.stringify(Array.isArray(skills) ? skills : []);
    if (experience !== undefined) dataToUpdate.experience = experience;
    if (githubUrl !== undefined) dataToUpdate.githubUrl = githubUrl;
    if (linkedinUrl !== undefined) dataToUpdate.linkedinUrl = linkedinUrl;
    if (portfolioUrl !== undefined) dataToUpdate.portfolioUrl = portfolioUrl;
    if (isAvailable !== undefined) dataToUpdate.isAvailable = Boolean(isAvailable);

    if (avatar !== undefined) {
      if (avatar === null || avatar === '') {
        dataToUpdate.avatar = null;
        dataToUpdate.hasAvatar = false;
      } else {
        dataToUpdate.avatar = avatar;
        dataToUpdate.hasAvatar = true;
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: userDetailSelect,
    });

    await Promise.all([
      cache.delPattern('users_query'),
      cache.delPattern('teams_query'),
      cache.delPattern('team_detail'),
    ]);

    return res.status(200).json({
      success: true,
      data: formatUserDetail(updatedUser, true),
      message: 'Profile updated successfully.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to update profile.' });
  }
}
