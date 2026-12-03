import { Response } from 'express';
import { prisma } from '../config/db';
import { formatTeamRequest } from '../utils/formatters';
import { AuthRequest } from '../middleware/auth';
import { SocketService } from '../services/socketService';

const requestInclude = {
  sender: true,
  receiver: true,
  team: { include: { leader: true, members: { include: { user: true } }, hackathon: true } },
};

export async function createRequest(req: AuthRequest, res: Response) {
  try {
    const senderId = req.user?.id;
    const { type, receiverId, teamId, message } = req.body;

    if (!senderId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    if (senderId === receiverId) {
      return res.status(400).json({ success: false, data: null, message: 'You cannot send a request to yourself.' });
    }

    const team = await prisma.team.findUnique({ where: { id: teamId }, include: { members: true } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    const sender = await prisma.user.findUnique({ where: { id: senderId } });
    if (!sender) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    if (type === 'join_request') {
      if (receiverId !== team.leaderId) {
        return res.status(400).json({ success: false, data: null, message: 'Join requests must be sent to the team leader.' });
      }
      if (team.members.some((m) => m.userId === senderId)) {
        return res.status(400).json({ success: false, data: null, message: 'You are already a member of this team.' });
      }
    }

    if (type === 'invitation') {
      if (team.leaderId !== senderId && req.user?.role !== 'admin') {
        return res.status(403).json({ success: false, data: null, message: 'Only the team leader can invite members.' });
      }
      if (team.members.some((m) => m.userId === receiverId)) {
        return res.status(400).json({ success: false, data: null, message: 'That user is already a member of this team.' });
      }
    }

    if (team.members.length >= team.maxSize) {
      return res.status(400).json({ success: false, data: null, message: 'This team is already full.' });
    }

    const existingReq = await prisma.teamRequest.findFirst({
      where: { senderId, receiverId, teamId, status: 'pending' },
    });

    if (existingReq) {
      return res.status(400).json({ success: false, data: null, message: 'A pending request already exists.' });
    }

    const teamReq = await prisma.teamRequest.create({
      data: { type, senderId, receiverId, teamId, message: message || '' },
      include: requestInclude,
    });

    const notifText =
      type === 'join_request'
        ? `${sender.name} requested to join ${team.teamName}.`
        : `${sender.name} invited you to join ${team.teamName}.`;

    const notification = await prisma.notification.create({
      data: { userId: receiverId, text: notifText, type },
    });

    SocketService.sendNotificationToUser(receiverId, notification);

    return res.status(201).json({
      success: true,
      data: formatTeamRequest(teamReq),
      message: 'Request created successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to create request.' });
  }
}

export async function getUserRequests(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, data: null, message: 'Unauthorized' });
    }

    const requests = await prisma.teamRequest.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
      orderBy: { createdAt: 'desc' },
      include: requestInclude,
    });

    return res.status(200).json({
      success: true,
      data: requests.map(formatTeamRequest),
      message: 'Team requests retrieved successfully.',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to fetch requests.' });
  }
}

export async function getTeamRequests(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.id;
    const { teamId } = req.params;

    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) {
      return res.status(404).json({ success: false, data: null, message: 'Team not found.' });
    }

    if (team.leaderId !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, data: null, message: 'Only the team leader can view pending requests.' });
    }

    const requests = await prisma.teamRequest.findMany({
      where: { teamId, status: 'pending' },
      orderBy: { createdAt: 'desc' },
      include: requestInclude,
    });

    return res.status(200).json({
      success: true,
      data: requests.map(formatTeamRequest),
      message: 'Team requests retrieved successfully.',
    });
  } catch (error: any) {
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

    const teamReq = await prisma.teamRequest.findUnique({
      where: { id },
      include: { team: { include: { members: true } }, sender: true, receiver: true },
    });

    if (!teamReq) {
      return res.status(404).json({ success: false, data: null, message: 'Request not found.' });
    }

    if (teamReq.receiverId !== userId) {
      return res.status(403).json({ success: false, data: null, message: 'Only the recipient can respond to this request.' });
    }

    if (teamReq.status !== 'pending') {
      return res.status(400).json({ success: false, data: null, message: 'This request has already been resolved.' });
    }

    const newStatus = action === 'accept' ? 'accepted' : 'rejected';
    const memberUserId = teamReq.type === 'join_request' ? teamReq.senderId : teamReq.receiverId;

    if (action === 'accept') {
      const alreadyMember = teamReq.team.members.some((m) => m.userId === memberUserId);
      if (alreadyMember) {
        return res.status(400).json({ success: false, data: null, message: 'This user is already a member of the team.' });
      }
      if (teamReq.team.members.length >= teamReq.team.maxSize) {
        return res.status(400).json({ success: false, data: null, message: 'The team is already full.' });
      }
    }

    const updatedReq = await prisma.$transaction(async (tx) => {
      const updated = await tx.teamRequest.update({
        where: { id },
        data: { status: newStatus },
        include: requestInclude,
      });

      if (action === 'accept') {
        await tx.teamMember.create({ data: { teamId: teamReq.teamId, userId: memberUserId } });

        if (teamReq.team.members.length + 1 >= teamReq.team.maxSize) {
          await tx.team.update({ where: { id: teamReq.teamId }, data: { status: 'full' } });
        }
      }

      return updated;
    });

    const notifReceiver = teamReq.senderId;
    const notifText = `Your ${teamReq.type.replace('_', ' ')} for ${teamReq.team.teamName} was ${newStatus}.`;

    const notification = await prisma.notification.create({
      data: { userId: notifReceiver, text: notifText, type: action === 'accept' ? 'acceptance' : 'rejection' },
    });

    SocketService.sendNotificationToUser(notifReceiver, notification);

    return res.status(200).json({
      success: true,
      data: formatTeamRequest(updatedReq),
      message: `Request ${newStatus} successfully.`,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, data: null, message: 'Failed to respond to request.' });
  }
}
