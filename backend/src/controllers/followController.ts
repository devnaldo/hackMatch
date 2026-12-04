import { Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/cache';
import { formatUserSummary } from '../utils/formatters';
import { userSummarySelect } from '../utils/queries';
import { AuthRequest } from '../middleware/auth';
import { notifyFollow } from '../services/notificationService';

async function clearUserCaches() {
  await Promise.all([cache.delPattern('users_query'), cache.delPattern('teams_query')]);
}

export async function followUser(req: AuthRequest, res: Response) {
  try {
    const followerId = req.user?.id;
    const followingId = req.params.id;
    if (!followerId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }
    if (followerId === followingId) {
      return res.status(400).json({ success: false, data: null, message: 'You cannot follow yourself.' });
    }

    const target = await prisma.user.findUnique({ where: { id: followingId }, select: { id: true, name: true } });
    if (!target) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }

    const existing = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId, followingId } },
      select: { id: true },
    });
    if (existing) {
      return res.status(400).json({ success: false, data: null, message: 'You already follow this user.' });
    }

    await prisma.follow.create({ data: { followerId, followingId } });
    const follower = await prisma.user.findUnique({ where: { id: followerId }, select: { name: true } });

    await notifyFollow({
      followerId,
      followerName: follower?.name || 'Someone',
      followingId,
    });
    await clearUserCaches();

    return res.status(201).json({ success: true, data: { isFollowing: true }, message: 'Now following this user.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to follow this user.' });
  }
}

export async function unfollowUser(req: AuthRequest, res: Response) {
  try {
    const followerId = req.user?.id;
    const followingId = req.params.id;
    if (!followerId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const result = await prisma.follow.deleteMany({ where: { followerId, followingId } });
    await clearUserCaches();

    return res.status(200).json({
      success: true,
      data: { isFollowing: false, removed: result.count > 0 },
      message: result.count > 0 ? 'Unfollowed this user.' : 'You were not following this user.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to unfollow this user.' });
  }
}

async function listFollows(req: AuthRequest, res: Response, direction: 'followers' | 'following') {
  try {
    const userId = req.params.id;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }

    const page = Number((req.query as { page?: number }).page) || 1;
    const limit = Number((req.query as { limit?: number }).limit) || 12;
    const skip = (page - 1) * limit;
    const where = direction === 'followers' ? { followingId: userId } : { followerId: userId };

    const [rows, total] = await Promise.all([
      prisma.follow.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          createdAt: true,
          follower: { select: userSummarySelect },
          following: { select: userSummarySelect },
        },
      }),
      prisma.follow.count({ where }),
    ]);

    const users = rows.map((row) => ({
      ...formatUserSummary(direction === 'followers' ? row.follower : row.following),
      followedAt: row.createdAt.toISOString(),
    }));

    return res.status(200).json({
      success: true,
      data: {
        users,
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
      },
      message: direction === 'followers' ? 'Followers retrieved.' : 'Following retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch follows.' });
  }
}

export async function getFollowers(req: AuthRequest, res: Response) {
  return listFollows(req, res, 'followers');
}

export async function getFollowing(req: AuthRequest, res: Response) {
  return listFollows(req, res, 'following');
}
