import { Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/redis';
import { formatUser } from '../utils/formatters';
import { AuthRequest } from '../middleware/auth';

export async function getAdminStats(req: AuthRequest, res: Response) {
  try {
    const [totalUsers, totalTeams, totalHackathons, totalIdeas, availableUsers, bannedUsers, domainGroups, modeGroups, recentUsers] =
      await Promise.all([
        prisma.user.count(),
        prisma.team.count(),
        prisma.hackathon.count(),
        prisma.projectIdea.count(),
        prisma.user.count({ where: { isAvailable: true, isBanned: false } }),
        prisma.user.count({ where: { isBanned: true } }),
        prisma.projectIdea.groupBy({ by: ['domain'], _count: { _all: true } }),
        prisma.hackathon.groupBy({ by: ['mode'], _count: { _all: true } }),
        prisma.user.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { teamMemberships: true, hackathonRegistrations: true, badges: true },
        }),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalTeams,
          totalHackathons,
          totalIdeas,
          availableUsers,
          bannedUsers,
          domainStats: domainGroups.map((group) => ({ _id: group.domain, count: group._count._all })),
          hackathonStats: modeGroups.map((group) => ({ _id: group.mode, count: group._count._all })),
        },
        recentUsers: recentUsers.map((user) => formatUser(user, true)),
      },
      message: 'Admin dashboard statistics retrieved successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch admin stats.' });
  }
}

export async function getAdminUsers(req: AuthRequest, res: Response) {
  try {
    const { search, role, page, limit } = req.query as unknown as {
      search?: string;
      role?: string;
      page: number;
      limit: number;
    };

    const pageNum = page;
    const limitNum = limit;
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { college: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: { teamMemberships: true, hackathonRegistrations: true, badges: true },
      }),
      prisma.user.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        users: users.map((user) => formatUser(user, true)),
        pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
      },
      message: 'Users retrieved successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch users.' });
  }
}

export async function toggleUserBan(req: AuthRequest, res: Response) {
  try {
    const actorId = req.user?.id;
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ success: false, data: null, message: 'Admin accounts cannot be banned.' });
    }

    if (user.id === actorId) {
      return res.status(400).json({ success: false, data: null, message: 'You cannot ban your own account.' });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isBanned: !user.isBanned },
      include: { teamMemberships: true, hackathonRegistrations: true, badges: true },
    });

    await cache.delPattern('users_query');

    return res.status(200).json({
      success: true,
      data: formatUser(updated, true),
      message: `User ${updated.isBanned ? 'banned' : 'unbanned'} successfully.`,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to toggle ban status.' });
  }
}

export async function deleteUser(req: AuthRequest, res: Response) {
  try {
    const actorId = req.user?.id;
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ success: false, data: null, message: 'Admin accounts cannot be deleted.' });
    }

    if (user.id === actorId) {
      return res.status(400).json({ success: false, data: null, message: 'You cannot delete your own account.' });
    }

    await prisma.user.delete({ where: { id } });
    await cache.delPattern('users_query');

    return res.status(200).json({ success: true, data: null, message: 'User account deleted.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to delete user account.' });
  }
}
