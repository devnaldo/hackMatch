import { Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/cache';
import { formatHackathonSummary, formatTeamSummary, formatUserSummary } from '../utils/formatters';
import { hackathonSummarySelect, teamSummaryInclude, userSummarySelect } from '../utils/queries';
import { AuthRequest } from '../middleware/auth';
import { emitToRoom, teamRoom, disconnectUserSockets } from '../services/realtime';
import { getSyncStatus, syncHackathons } from '../services/hackathonSyncService';

type AuthHandler = (req: AuthRequest, res: Response) => Promise<Response>;

async function audit(actorId: string | undefined, action: string, targetType: string, targetId?: string, details?: string) {
  if (!actorId) return;
  await prisma.auditLog.create({
    data: { actorId, action, targetType, targetId, details },
  });
}

async function clearHackathonCaches() {
  await Promise.all([
    cache.delPattern('hackathons_query'),
    cache.delPattern('hackathons_upcoming'),
    cache.delPattern('hackathon_detail'),
  ]);
}

function hackathonData(body: Record<string, unknown>) {
  const mode = body.mode as string | undefined;
  const city = (body.city as string | undefined) || '';
  const data: Record<string, unknown> = {
    title: body.title,
    description: body.description,
    organizer: (body.organizer as string | undefined)?.trim() || 'HackMatch',
    date: body.date,
    endDate: (body.endDate as string | undefined) || null,
    registrationDeadline: body.registrationDeadline,
    mode: mode || 'online',
    city: city || null,
    location: (body.location as string | undefined)?.trim()
      || (mode === 'online' ? 'Online' : city || 'In person'),
    prizePool: (body.prizePool as string | undefined)?.trim() || 'See official site',
    websiteUrl: (body.websiteUrl as string | undefined) || null,
    registrationLink: (body.websiteUrl as string | undefined) || (body.registrationLink as string | undefined) || null,
    rules: (body.rules as string | undefined) || null,
    minTeamSize: typeof body.minTeamSize === 'number' ? body.minTeamSize : 1,
    maxTeamSize: typeof body.maxTeamSize === 'number' ? body.maxTeamSize : 4,
    tags: JSON.stringify(Array.isArray(body.tags) ? body.tags : []),
  };
  return data;
}

export async function listAdminHackathons(req: AuthRequest, res: Response) {
  try {
    const query = req.query as { search?: string; page?: number; limit?: number };
    const page = Number(query.page) || 1;
    const limit = Math.min(Number(query.limit) || 20, 100);
    const where: Record<string, unknown> = {};
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { organizer: { contains: query.search, mode: 'insensitive' } },
        { city: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [hackathons, total] = await Promise.all([
      prisma.hackathon.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { date: 'asc' },
        select: hackathonSummarySelect,
      }),
      prisma.hackathon.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        hackathons: hackathons.map(formatHackathonSummary),
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
      },
      message: 'Admin hackathons retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch admin hackathons.' });
  }
}

export async function createHackathon(req: AuthRequest, res: Response) {
  try {
    const hackathon = await prisma.hackathon.create({
      data: {
        ...hackathonData(req.body),
        isActive: req.body.isActive !== false,
        isExternal: false,
        isEditedByAdmin: true,
      } as never,
      select: hackathonSummarySelect,
    });
    await clearHackathonCaches();
    await audit(req.user?.id, 'hackathon.create', 'hackathon', hackathon.id, hackathon.title ?? undefined);
    return res.status(201).json({ success: true, data: formatHackathonSummary(hackathon), message: 'Hackathon created.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to create hackathon.' });
  }
}

export async function updateHackathon(req: AuthRequest, res: Response) {
  try {
    const existing = await prisma.hackathon.findUnique({ where: { id: req.params.id }, select: { id: true, title: true } });
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Hackathon not found.' });
    }

    const body = req.body as Record<string, unknown>;
    const data: Record<string, unknown> = {};
    const fields = ['title', 'description', 'organizer', 'date', 'endDate', 'registrationDeadline', 'mode', 'city', 'location', 'prizePool', 'websiteUrl', 'registrationLink', 'rules', 'minTeamSize', 'maxTeamSize'];
    for (const field of fields) {
      if (body[field] !== undefined) data[field] = body[field] === '' ? null : body[field];
    }
    if (body.tags !== undefined) data.tags = JSON.stringify(Array.isArray(body.tags) ? body.tags : []);
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    data.isEditedByAdmin = true;

    const hackathon = await prisma.hackathon.update({
      where: { id: existing.id },
      data: data as never,
      select: hackathonSummarySelect,
    });
    await clearHackathonCaches();
    await audit(req.user?.id, 'hackathon.update', 'hackathon', hackathon.id, hackathon.title ?? undefined);
    return res.status(200).json({ success: true, data: formatHackathonSummary(hackathon), message: 'Hackathon updated.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to update hackathon.' });
  }
}

export async function deleteHackathon(req: AuthRequest, res: Response) {
  try {
    const existing = await prisma.hackathon.findUnique({ where: { id: req.params.id }, select: { id: true, title: true } });
    if (!existing) {
      return res.status(404).json({ success: false, data: null, message: 'Hackathon not found.' });
    }
    await prisma.hackathon.delete({ where: { id: existing.id } });
    await clearHackathonCaches();
    await audit(req.user?.id, 'hackathon.delete', 'hackathon', existing.id, existing.title);
    return res.status(200).json({ success: true, data: null, message: 'Hackathon deleted.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to delete hackathon.' });
  }
}

export async function listAdminTeams(req: AuthRequest, res: Response) {
  try {
    const query = req.query as { search?: string; page?: number; limit?: number };
    const page = Number(query.page) || 1;
    const limit = Math.min(Number(query.limit) || 20, 100);
    const where: Record<string, unknown> = {};
    if (query.search) {
      where.OR = [
        { teamName: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [teams, total] = await Promise.all([
      prisma.team.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: teamSummaryInclude,
      }),
      prisma.team.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        teams: teams.map(formatTeamSummary),
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
      },
      message: 'Admin teams retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch admin teams.' });
  }
}

export async function deleteAdminTeam(req: AuthRequest, res: Response) {
  try {
    const team = await prisma.team.findUnique({ where: { id: req.params.id }, select: { id: true, teamName: true } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }
    await prisma.team.delete({ where: { id: team.id } });
    await Promise.all([cache.delPattern('teams_query'), cache.delPattern(`team_detail:${team.id}`)]);
    emitToRoom(teamRoom(team.id), 'chat:removed', { teamId: team.id, reason: 'This team was removed by an admin.' });
    await audit(req.user?.id, 'team.delete', 'team', team.id, team.teamName);
    return res.status(200).json({ success: true, data: null, message: 'Team deleted.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to delete team.' });
  }
}

export async function listAdminUsers(req: AuthRequest, res: Response) {
  try {
    const query = req.query as { search?: string; page?: number; limit?: number };
    const page = Number(query.page) || 1;
    const limit = Math.min(Number(query.limit) || 20, 100);
    const where: Record<string, unknown> = {};
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { college: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          ...userSummarySelect,
          email: true,
          isBanned: true,
          createdAt: true,
          _count: { select: { followers: true, following: true, teamsLed: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        users: users.map((user) => ({
          ...formatUserSummary(user),
          email: user.email,
          isBanned: user.isBanned,
          followerCount: user._count.followers,
          followingCount: user._count.following,
          teamsLed: user._count.teamsLed,
          createdAt: user.createdAt.toISOString(),
        })),
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
      },
      message: 'Admin users retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch admin users.' });
  }
}

async function adminCount() {
  return prisma.user.count({ where: { role: 'admin' } });
}

export async function deleteAdminUser(req: AuthRequest, res: Response) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }
    if (user.role === 'admin' && (await adminCount()) <= 1) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'The last admin cannot be deleted. Promote another admin first.',
      });
    }

    await prisma.user.delete({ where: { id: user.id } });
    await Promise.all([cache.delPattern('users_query'), cache.delPattern('teams_query')]);
    disconnectUserSockets(user.id);
    await audit(req.user?.id, 'user.delete', 'user', user.id, user.email);
    return res.status(200).json({ success: true, data: null, message: 'User deleted.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to delete user.' });
  }
}

async function changeRole(req: AuthRequest, res: Response, role: 'admin' | 'user') {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, name: true, role: true },
    });
    if (!user) {
      return res.status(404).json({ success: false, data: null, message: 'User not found.' });
    }
    if (role === 'user' && user.role === 'admin' && (await adminCount()) <= 1) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'The last admin cannot be demoted. Promote another admin first.',
      });
    }

    const updated = await prisma.user.update({ where: { id: user.id }, data: { role } });
    await cache.delPattern('users_query');
    await audit(req.user?.id, role === 'admin' ? 'user.promote' : 'user.demote', 'user', user.id, updated.email);
    return res.status(200).json({
      success: true,
      data: formatUserSummary(updated),
      message: role === 'admin' ? 'User promoted to admin.' : 'User demoted to user.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to change role.' });
  }
}

export async function promoteUser(req: AuthRequest, res: Response) {
  return changeRole(req, res, 'admin');
}

export async function demoteUser(req: AuthRequest, res: Response) {
  return changeRole(req, res, 'user');
}

export async function listAuditLogs(req: AuthRequest, res: Response) {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { actor: { select: { id: true, name: true, email: true } } },
    });
    return res.status(200).json({
      success: true,
      data: logs.map((log) => ({
        _id: log.id,
        id: log.id,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        details: log.details,
        actor: log.actor,
        createdAt: log.createdAt.toISOString(),
      })),
      message: 'Audit log retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch audit log.' });
  }
}

export async function syncHackathonsNow(req: AuthRequest, res: Response) {
  try {
    const summary = await syncHackathons();
    await audit(req.user?.id, 'hackathon.sync', 'hackathon', undefined, JSON.stringify(summary));
    return res.status(200).json({
      success: true,
      data: { ...summary, status: await getSyncStatus() },
      message: summary.errors.length ? 'Sync finished with source errors.' : 'Sync finished.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Sync failed.' });
  }
}

export async function getAdminSyncStatus(req: AuthRequest, res: Response) {
  try {
    return res.status(200).json({ success: true, data: await getSyncStatus(), message: 'Sync status retrieved.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch sync status.' });
  }
}

// Keeps the handler type used by the router explicit.
export type { AuthHandler };
