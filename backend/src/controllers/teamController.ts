import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/cache';
import { formatTeamDetail, formatTeamSummary } from '../utils/formatters';
import { teamInclude } from '../utils/queries';
import { normalizeSkills } from '../utils/skills';
import { emitToRoom, emitToUser, teamRoom } from '../services/realtime';
import { AuthRequest } from '../middleware/auth';

export async function getTeams(req: Request, res: Response) {
  try {
    const { search, skill, hackathonId, status, memberId, page, limit } = req.query as unknown as {
      search?: string;
      skill?: string;
      hackathonId?: string;
      status?: string;
      memberId?: string;
      page: number;
      limit: number;
    };

    const cacheKey = `teams_query:${search || ''}:${skill || ''}:${hackathonId || ''}:${status || ''}:${memberId || ''}:${page}:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const skip = (page - 1) * limit;
    const where: any = {};
    if (hackathonId) where.hackathonId = hackathonId;
    if (status) where.status = status;
    if (skill) where.requiredSkills = { contains: skill, mode: 'insensitive' };
    if (memberId) {
      where.OR = [{ leaderId: memberId }, { members: { some: { userId: memberId } } }];
    }
    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { teamName: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
            { requiredSkills: { contains: search, mode: 'insensitive' } },
            { tags: { contains: search, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const [teams, total] = await Promise.all([
      prisma.team.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: teamInclude,
      }),
      prisma.team.count({ where }),
    ]);

    const payload = {
      success: true,
      data: {
        teams: teams.map(formatTeamSummary),
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
      message: 'Teams retrieved successfully.',
    };
    await cache.set(cacheKey, payload, 30);

    return res.status(200).json(payload);
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch teams.' });
  }
}

export async function getTeamById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const cacheKey = `team_detail:${id}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const team = await prisma.team.findUnique({ where: { id }, include: teamInclude });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    const payload = {
      success: true,
      data: formatTeamDetail(team),
      message: 'Team details retrieved.',
    };
    await cache.set(cacheKey, payload, 30);

    return res.status(200).json(payload);
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch team.' });
  }
}

export async function createTeam(req: AuthRequest, res: Response) {
  try {
    const leaderId = req.user?.id;
    if (!leaderId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const { teamName, description, requiredSkills, maxSize, hackathonId } = req.body;
    const normalized = normalizeSkills(requiredSkills);
    if (normalized.error) {
      return res.status(400).json({ success: false, data: null, message: normalized.error });
    }

    if (hackathonId) {
      const hackathon = await prisma.hackathon.findUnique({ where: { id: hackathonId }, select: { id: true } });
      if (!hackathon) {
        return res.status(400).json({ success: false, data: null, message: 'The selected hackathon does not exist.' });
      }
    }

    const team = await prisma.team.create({
      data: {
        teamName,
        description,
        leaderId,
        requiredSkills: JSON.stringify(normalized.skills),
        maxSize: maxSize || 4,
        hackathonId: hackathonId || null,
        members: { create: { userId: leaderId } },
      },
      include: teamInclude,
    });

    await cache.delPattern('teams_query');

    return res.status(201).json({
      success: true,
      data: formatTeamDetail(team),
      message: 'Team created successfully.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to create team.' });
  }
}

export async function updateTeam(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    const team = await prisma.team.findUnique({ where: { id }, include: { members: { select: { userId: true } } } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }
    if (team.leaderId !== userId) {
      return res.status(403).json({ success: false, data: null, message: 'Only the team leader can edit this team.' });
    }

    const { teamName, description, requiredSkills, maxSize, hackathonId, status } = req.body;
    const normalized = normalizeSkills(requiredSkills);
    if (requiredSkills !== undefined && normalized.error) {
      return res.status(400).json({ success: false, data: null, message: normalized.error });
    }

    const updateData: any = {};
    if (teamName !== undefined) updateData.teamName = teamName;
    if (description !== undefined) updateData.description = description;
    if (requiredSkills !== undefined) updateData.requiredSkills = JSON.stringify(normalized.skills);
    if (hackathonId !== undefined) updateData.hackathonId = hackathonId || null;
    if (maxSize !== undefined) {
      if (maxSize < team.members.length) {
        return res.status(400).json({ success: false, data: null, message: 'Team size cannot be smaller than the current roster.' });
      }
      updateData.maxSize = maxSize;
    }
    if (status !== undefined) updateData.status = status;

    const updatedTeam = await prisma.team.update({ where: { id }, data: updateData, include: teamInclude });
    await Promise.all([cache.delPattern('teams_query'), cache.delPattern(`team_detail:${id}`)]);

    return res.status(200).json({
      success: true,
      data: formatTeamDetail(updatedTeam),
      message: 'Team updated successfully.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to update team.' });
  }
}

export async function leaveTeam(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const team = await prisma.team.findUnique({
      where: { id },
      select: { leaderId: true, status: true },
    });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }
    if (team.leaderId === userId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Leaders cannot leave their own team. Disband it instead.',
      });
    }

    const result = await prisma.teamMember.deleteMany({ where: { teamId: id, userId } });
    if (result.count === 0) {
      return res.status(400).json({ success: false, data: null, message: 'You are not a member of this team.' });
    }

    if (team.status === 'full') {
      await prisma.team.update({ where: { id }, data: { status: 'open' } });
    }

    await Promise.all([cache.delPattern('teams_query'), cache.delPattern(`team_detail:${id}`)]);
    emitToUser(userId, 'chat:removed', { teamId: id, reason: 'You left this team.' });

    return res.status(200).json({ success: true, data: null, message: 'You left the team.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to leave team.' });
  }
}

export async function deleteTeam(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    const team = await prisma.team.findUnique({ where: { id }, select: { leaderId: true } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }
    if (team.leaderId !== userId) {
      return res.status(403).json({ success: false, data: null, message: 'Only the team leader can disband this team.' });
    }

    await prisma.team.delete({ where: { id } });
    await Promise.all([cache.delPattern('teams_query'), cache.delPattern(`team_detail:${id}`)]);
    emitToRoom(teamRoom(id), 'chat:removed', {
      teamId: id,
      reason: 'This team was disbanded.',
    });

    return res.status(200).json({ success: true, data: null, message: 'Team disbanded.' });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to delete team.' });
  }
}
