import { Response } from 'express';
import { prisma } from '../config/db';
import { cache } from '../config/cache';
import { formatTeamRequest } from '../utils/formatters';
import { requestInclude } from '../utils/queries';
import { AuthRequest } from '../middleware/auth';
import { notifyJoinRequest, notifyRequestResponse } from '../services/notificationService';

export async function createRequest(req: AuthRequest, res: Response) {
  try {
    const senderId = req.user?.id;
    const { teamId, message } = req.body;

    if (!senderId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: {
        id: true,
        teamName: true,
        leaderId: true,
        maxSize: true,
        status: true,
        members: { select: { userId: true } },
      },
    });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }
    if (team.status !== 'open') {
      return res.status(400).json({ success: false, data: null, message: 'This team is not accepting requests.' });
    }
    if (team.leaderId === senderId) {
      return res.status(400).json({ success: false, data: null, message: 'You already lead this team.' });
    }
    if (team.members.some((member) => member.userId === senderId)) {
      return res.status(400).json({ success: false, data: null, message: 'You are already a member of this team.' });
    }
    if (team.members.length >= team.maxSize) {
      return res.status(400).json({ success: false, data: null, message: 'This team is already full.' });
    }

    const existingRequest = await prisma.teamRequest.findFirst({
      where: { senderId, receiverId: team.leaderId, teamId, status: 'pending' },
      select: { id: true },
    });
    if (existingRequest) {
      return res.status(400).json({ success: false, data: null, message: 'You already have a pending request for this team.' });
    }

    const teamRequest = await prisma.teamRequest.create({
      data: {
        type: 'join_request',
        senderId,
        receiverId: team.leaderId,
        teamId,
        message: message || '',
      },
      include: requestInclude,
    });

    const sender = await prisma.user.findUnique({ where: { id: senderId }, select: { name: true } });
    await notifyJoinRequest({
      leaderId: team.leaderId,
      senderName: sender?.name || 'Someone',
      teamId,
      teamName: team.teamName,
    });

    return res.status(201).json({
      success: true,
      data: formatTeamRequest(teamRequest),
      message: 'Join request sent.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to send join request.' });
  }
}

export async function getUserRequests(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const { direction, status } = req.query as unknown as {
      direction: 'received' | 'sent' | 'all';
      status?: string;
    };

    const where: any = {};
    if (direction === 'received') where.receiverId = userId;
    else if (direction === 'sent') where.senderId = userId;
    else where.OR = [{ senderId: userId }, { receiverId: userId }];
    if (status) where.status = status;

    const requests = await prisma.teamRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: requestInclude,
    });

    return res.status(200).json({
      success: true,
      data: requests.map(formatTeamRequest),
      message: 'Requests retrieved successfully.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch requests.' });
  }
}

export async function getMyTeamRequest(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { teamId } = req.params;
    const team = await prisma.team.findUnique({ where: { id: teamId }, select: { id: true } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    const request = await prisma.teamRequest.findFirst({
      where: { teamId, senderId: userId, type: 'join_request' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { status: true },
    });

    return res.status(200).json({
      success: true,
      data: { status: request?.status || null },
      message: 'Your join request status retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch your join request.' });
  }
}

export async function getTeamRequests(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { teamId } = req.params;

    const team = await prisma.team.findUnique({ where: { id: teamId }, select: { leaderId: true } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }
    if (team.leaderId !== userId) {
      return res.status(403).json({ success: false, data: null, message: 'Only the team leader can view requests.' });
    }

    const requests = await prisma.teamRequest.findMany({
      where: { teamId, status: 'pending' },
      orderBy: { createdAt: 'desc' },
      include: requestInclude,
    });

    return res.status(200).json({
      success: true,
      data: requests.map(formatTeamRequest),
      message: 'Team requests retrieved.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch team requests.' });
  }
}

export async function respondToRequest(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { action } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const teamRequest = await prisma.teamRequest.findUnique({
      where: { id },
      include: { team: { select: { id: true, teamName: true, members: { select: { userId: true } }, maxSize: true } } },
    });
    if (!teamRequest) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found.' });
    }
    if (teamRequest.receiverId !== userId) {
      return res.status(403).json({ success: false, data: null, message: 'Only the recipient can respond to this request.' });
    }
    if (teamRequest.status !== 'pending') {
      return res.status(400).json({ success: false, data: null, message: 'This request was already resolved.' });
    }

    const memberUserId = teamRequest.senderId;
    if (action === 'accept') {
      if (teamRequest.team.members.some((member) => member.userId === memberUserId)) {
        return res.status(400).json({ success: false, data: null, message: 'This user is already a member.' });
      }
      if (teamRequest.team.members.length >= teamRequest.team.maxSize) {
        return res.status(400).json({ success: false, data: null, message: 'The team is already full.' });
      }
    }

    const updatedRequest = await prisma.$transaction(async (tx) => {
      const updated = await tx.teamRequest.update({
        where: { id },
        data: { status: action === 'accept' ? 'accepted' : 'rejected' },
        include: requestInclude,
      });

      if (action === 'accept') {
        await tx.teamMember.create({ data: { teamId: teamRequest.teamId, userId: memberUserId } });
        if (teamRequest.team.members.length + 1 >= teamRequest.team.maxSize) {
          await tx.team.update({ where: { id: teamRequest.teamId }, data: { status: 'full' } });
        }
      }

      return updated;
    });

    await Promise.all([
      cache.delPattern('teams_query'),
      cache.delPattern(`team_detail:${teamRequest.teamId}`),
    ]);

    await notifyRequestResponse({
      senderId: memberUserId,
      teamId: teamRequest.teamId,
      teamName: teamRequest.team.teamName,
      accepted: action === 'accept',
    });

    return res.status(200).json({
      success: true,
      data: formatTeamRequest(updatedRequest),
      message: action === 'accept' ? 'Request accepted.' : 'Request declined.',
    });
  } catch {
    return res.status(500).json({ success: false, data: null, message: 'Failed to respond to request.' });
  }
}
