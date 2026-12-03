import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/redis';
import { formatUser } from '../utils/formatters';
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

    if (available === 'true') {
      where.isAvailable = true;
    }

    if (experience) {
      where.experience = experience;
    }

    if (skill) {
      where.skills = { contains: skill, mode: 'insensitive' };
    }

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
        include: {
          teamMemberships: true,
          hackathonRegistrations: true,
          badges: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    const payload = {
      success: true,
      data: {
        users: users.map((user) => formatUser(user)),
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
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch users.' });
  }
}

export async function lookupUserByEmail(req: AuthRequest, res: Response) {
  try {
    const { email } = req.query as { email?: string };
    if (!email) {
      return res.status(400).json({ success: false, data: null, message: 'An email address is required.' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, name: true, college: true, profilePicture: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'No user found with this email address.' });
    }

    return res.status(200).json({
      success: true,
      data: { _id: user.id, id: user.id, name: user.name, college: user.college, profilePicture: user.profilePicture },
      message: 'User found.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to look up user.' });
  }
}

export async function getUserById(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        teamMemberships: true,
        hackathonRegistrations: true,
        badges: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      data: formatUser(user),
      message: 'User details retrieved.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch user.' });
  }
}

export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const { name, college, branch, bio, profilePicture, skills, experience, githubUrl, linkedinUrl, portfolioUrl, isAvailable } = req.body;

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (college !== undefined) dataToUpdate.college = college;
    if (branch !== undefined) dataToUpdate.branch = branch;
    if (bio !== undefined) dataToUpdate.bio = bio;
    if (profilePicture !== undefined) dataToUpdate.profilePicture = profilePicture;
    if (skills !== undefined) dataToUpdate.skills = JSON.stringify(Array.isArray(skills) ? skills : []);
    if (experience !== undefined) dataToUpdate.experience = experience;
    if (githubUrl !== undefined) dataToUpdate.githubUrl = githubUrl;
    if (linkedinUrl !== undefined) dataToUpdate.linkedinUrl = linkedinUrl;
    if (portfolioUrl !== undefined) dataToUpdate.portfolioUrl = portfolioUrl;
    if (isAvailable !== undefined) dataToUpdate.isAvailable = Boolean(isAvailable);

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      include: {
        teamMemberships: true,
        hackathonRegistrations: true,
        badges: true,
      },
    });

    await cache.delPattern('users_query');

    return res.status(200).json({
      success: true,
      data: formatUser(updatedUser, true),
      message: 'Profile updated successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to update profile.' });
  }
}
