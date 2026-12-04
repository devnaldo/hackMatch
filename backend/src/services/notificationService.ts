import { prisma } from '../config/db';
import { formatNotification } from '../utils/formatters';
import { emitToUser, isUserViewingChat } from './realtime';

interface CreateNotificationInput {
  userId: string;
  text: string;
  type: string;
  link?: string;
  groupKey?: string;
}

export async function createNotification(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      text: input.text,
      type: input.type,
      link: input.link,
      groupKey: input.groupKey,
    },
  });

  emitToUser(input.userId, 'notification:new', formatNotification(notification));
  return notification;
}

interface TeamChatNotificationInput {
  teamId: string;
  teamName: string;
  recipientIds: string[];
}

/**
 * One grouped, unread notification per member per team. The first message
 * creates it; later messages increment the count instead of adding noise.
 */
export async function notifyTeamChat({ teamId, teamName, recipientIds }: TeamChatNotificationInput) {
  const groupKey = `team_chat:${teamId}`;
  const link = `/teams/${teamId}?tab=chat`;
  const uniqueRecipients = [...new Set(recipientIds)].filter(
    (userId) => !isUserViewingChat(userId, teamId)
  );

  for (const userId of uniqueRecipients) {
    const existing = await prisma.notification.findFirst({
      where: { userId, groupKey, isRead: false },
      orderBy: { updatedAt: 'desc' },
    });

    let notification;
    if (existing) {
      const count = existing.count + 1;
      notification = await prisma.notification.update({
        where: { id: existing.id },
        data: {
          count,
          text: `${count} new messages in ${teamName}`,
          link,
          updatedAt: new Date(),
        },
      });
    } else {
      notification = await prisma.notification.create({
        data: {
          userId,
          type: 'team_chat',
          groupKey,
          link,
          count: 1,
          text: `New message in ${teamName}`,
        },
      });
    }

    emitToUser(userId, 'notification:new', formatNotification(notification));
  }
}

export async function notifyJoinRequest(input: {
  leaderId: string;
  senderName: string;
  teamId: string;
  teamName: string;
}) {
  return createNotification({
    userId: input.leaderId,
    type: 'join_request',
    link: `/teams/${input.teamId}`,
    text: `${input.senderName} asked to join ${input.teamName}.`,
  });
}

export async function notifyRequestResponse(input: {
  senderId: string;
  teamId: string;
  teamName: string;
  accepted: boolean;
}) {
  return createNotification({
    userId: input.senderId,
    type: input.accepted ? 'request_accepted' : 'request_rejected',
    link: `/teams/${input.teamId}`,
    text: input.accepted
      ? `Your request to join ${input.teamName} was accepted.`
      : `Your request to join ${input.teamName} was declined.`,
  });
}

export async function notifyFollow(input: { followerId: string; followerName: string; followingId: string }) {
  return createNotification({
    userId: input.followingId,
    type: 'follow',
    link: `/profile/${input.followerId}`,
    text: `${input.followerName} started following you.`,
  });
}
