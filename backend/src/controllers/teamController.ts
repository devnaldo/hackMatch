import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/redis';
import { formatTeam } from '../utils/formatters';
import { AuthRequest } from '../middleware/auth';

const teamInclude = {
  leader: true,
  members: { include: { user: true } },
  hackathon: true,
};

export async function getTeams(req: Request, res: Response) {
  try {
    const { search, skill, hackathonId, status, page, limit } = req.query as unknown as {
      search?: string;
      skill?: string;
      hackathonId?: string;
      status?: string;
      page: number;
      limit: number;
    };

    const pageNum = page;
    const limitNum = limit;
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};

    if (hackathonId) where.hackathonId = hackathonId;
    if (status) where.status = status;
    if (skill) where.requiredSkills = { contains: skill, mode: 'insensitive' };
    if (search) {
      where.OR = [
        { teamName: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { projectIdea: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [teams, total] = await Promise.all([
      prisma.team.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: teamInclude,
      }),
      prisma.team.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        teams: teams.map(formatTeam),
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
        },
      },
      message: 'Teams retrieved successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch teams.' });
  }
}

export async function getTeamById(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const team = await prisma.team.findUnique({ where: { id }, include: teamInclude });

    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    return res.status(200).json({
      success: true,
      data: formatTeam(team),
      message: 'Team details retrieved.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch team.' });
  }
}

export async function createTeam(req: AuthRequest, res: Response) {
  try {
    const leaderId = req.user?.id;
    if (!leaderId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const { teamName, description, requiredSkills, maxSize, hackathonId, projectIdea, tags } = req.body;

    if (hackathonId) {
      const hackathon = await prisma.hackathon.findUnique({ where: { id: hackathonId } });
      if (!hackathon) {
        return res.status(400).json({ success: false, data: null, message: 'The selected hackathon does not exist.' });
      }
    }

    const team = await prisma.team.create({
      data: {
        teamName,
        description,
        leaderId,
        requiredSkills: JSON.stringify(Array.isArray(requiredSkills) ? requiredSkills : []),
        maxSize: maxSize || 4,
        hackathonId: hackathonId || null,
        projectIdea: projectIdea || '',
        tags: JSON.stringify(Array.isArray(tags) ? tags : []),
        members: { create: { userId: leaderId } },
      },
      include: teamInclude,
    });

    await cache.delPattern('teams_query');

    return res.status(201).json({
      success: true,
      data: formatTeam(team),
      message: 'Team created successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to create team.' });
  }
}

export async function updateTeam(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    const team = await prisma.team.findUnique({ where: { id } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    if (team.leaderId !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, data: null, message: 'Only the team leader or an admin can edit this team.' });
    }

    const { teamName, description, requiredSkills, maxSize, status, projectIdea, tags } = req.body;

    const updateData: any = {};
    if (teamName !== undefined) updateData.teamName = teamName;
    if (description !== undefined) updateData.description = description;
    if (requiredSkills !== undefined) updateData.requiredSkills = JSON.stringify(Array.isArray(requiredSkills) ? requiredSkills : []);
    if (maxSize !== undefined) updateData.maxSize = maxSize;
    if (status !== undefined) updateData.status = status;
    if (projectIdea !== undefined) updateData.projectIdea = projectIdea;
    if (tags !== undefined) updateData.tags = JSON.stringify(Array.isArray(tags) ? tags : []);

    const updatedTeam = await prisma.team.update({
      where: { id },
      data: updateData,
      include: teamInclude,
    });

    await cache.delPattern('teams_query');

    return res.status(200).json({
      success: true,
      data: formatTeam(updatedTeam),
      message: 'Team updated successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to update team.' });
  }
}

export async function deleteTeam(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    const team = await prisma.team.findUnique({ where: { id } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    if (team.leaderId !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, data: null, message: 'Only the team leader or an admin can delete this team.' });
    }

    await prisma.team.delete({ where: { id } });
    await cache.delPattern('teams_query');

    return res.status(200).json({ success: true, data: null, message: 'Team deleted successfully.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to delete team.' });
  }
}

export async function joinTeam(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const team = await tx.team.findUnique({ where: { id }, include: { members: true } });

      if (!team) return { error: 'not_found' as const };
      if (team.status === 'closed') return { error: 'closed' as const };
      if (team.members.length >= team.maxSize) return { error: 'full' as const };
      if (team.members.some((m) => m.userId === userId)) return { error: 'member' as const };

      await tx.teamMember.create({ data: { teamId: id, userId } });

      if (team.members.length + 1 >= team.maxSize) {
        await tx.team.update({ where: { id }, data: { status: 'full' } });
      }

      return { teamId: id };
    });

    if ('error' in result) {
      const messages: Record<string, string> = {
        not_found: 'Team not found.',
        closed: 'This team is closed.',
        full: 'Team is already full.',
        member: 'You are already a member of this team.',
      };
      const code = String(result.error);
      const status = code === 'not_found' ? 404 : 400;
      return res.status(status).json({ success: false, data: null, message: messages[code] });
    }

    await cache.delPattern('teams_query');

    const updatedTeam = await prisma.team.findUnique({ where: { id }, include: teamInclude });

    return res.status(200).json({
      success: true,
      data: formatTeam(updatedTeam),
      message: 'Joined team successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to join team.' });
  }
}

export async function leaveTeam(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const team = await prisma.team.findUnique({ where: { id } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    if (team.leaderId === userId) {
      return res.status(400).json({ success: false, data: null, message: 'Team leaders must disband the team instead of leaving.' });
    }

    const membership = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId: id, userId } },
    });

    if (!membership) {
      return res.status(400).json({ success: false, data: null, message: 'You are not a member of this team.' });
    }

    await prisma.teamMember.delete({ where: { teamId_userId: { teamId: id, userId } } });
    await prisma.team.update({ where: { id }, data: { status: 'open' } });
    await cache.delPattern('teams_query');

    return res.status(200).json({ success: true, data: null, message: 'Left team successfully.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to leave team.' });
  }
}

export async function removeMember(req: AuthRequest, res: Response) {
  try {
    const actorId = req.user?.id;
    const { id, userId } = req.params;

    const team = await prisma.team.findUnique({ where: { id } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    if (team.leaderId !== actorId && req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, data: null, message: 'Only the team leader or an admin can remove members.' });
    }

    if (team.leaderId === userId) {
      return res.status(400).json({ success: false, data: null, message: 'The team leader cannot be removed.' });
    }

    const membership = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId: id, userId } },
    });

    if (!membership) {
      return res.status(404).json({ success: false, data: null, message: 'This user is not a member of the team.' });
    }

    await prisma.teamMember.delete({ where: { teamId_userId: { teamId: id, userId } } });
    if (team.status === 'full') {
      await prisma.team.update({ where: { id }, data: { status: 'open' } });
    }
    await cache.delPattern('teams_query');

    return res.status(200).json({ success: true, data: null, message: 'Member removed successfully.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to remove member.' });
  }
}
