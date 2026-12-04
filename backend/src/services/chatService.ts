import { prisma } from '../config/db';
import { formatChatMessage } from '../utils/formatters';
import { chatMessageInclude, userSummarySelect } from '../utils/queries';
import { isUserViewingChat } from './realtime';
import { notifyTeamChat } from './notificationService';

export const MAX_MESSAGE_LENGTH = 1000;
export const RATE_LIMIT_WINDOW_MS = 5000;
export const RATE_LIMIT_MAX = 5;

export type ChatErrorCode = 'team_not_found' | 'not_member' | 'empty' | 'too_long' | 'rate_limit';

export type ChatResult =
  | { ok: true; message: ReturnType<typeof formatChatMessage> }
  | { ok: false; code: ChatErrorCode; error: string };

const messageBuckets = new Map<string, number[]>();

export function resetChatRateLimits(): void {
  messageBuckets.clear();
}

export async function getTeamForMember(userId: string, teamId: string) {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: {
      id: true,
      teamName: true,
      leaderId: true,
      members: { select: { userId: true } },
    },
  });
  if (!team) return { team: null, isMember: false };
  const isMember = team.leaderId === userId || team.members.some((member) => member.userId === userId);
  return { team, isMember };
}

export async function sendChatMessage(userId: string, teamId: string, rawContent: unknown): Promise<ChatResult> {
  const content = typeof rawContent === 'string' ? rawContent.trim() : '';
  if (!content) {
    return { ok: false, code: 'empty', error: 'Message cannot be empty.' };
  }
  if (content.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, code: 'too_long', error: `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.` };
  }

  const { team, isMember } = await getTeamForMember(userId, teamId);
  if (!team) {
    return { ok: false, code: 'team_not_found', error: 'Team not found.' };
  }
  if (!isMember) {
    return { ok: false, code: 'not_member', error: 'Only team members can chat here.' };
  }

  const now = Date.now();
  const recent = (messageBuckets.get(userId) || []).filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    messageBuckets.set(userId, recent);
    return { ok: false, code: 'rate_limit', error: 'You are sending messages too quickly. Wait a moment.' };
  }
  recent.push(now);
  messageBuckets.set(userId, recent);

  const message = await prisma.message.create({
    data: { teamId, senderId: userId, content, type: 'text' },
    include: chatMessageInclude,
  });

  const recipientIds = [team.leaderId, ...team.members.map((member) => member.userId)]
    .filter((id) => id !== userId)
    .filter((id) => !isUserViewingChat(id, teamId));

  await notifyTeamChat({ teamId, teamName: team.teamName, recipientIds });

  return { ok: true, message: formatChatMessage(message) };
}

export async function getChatHistory(userId: string, teamId: string, before?: string, limit = 50) {
  const { team, isMember } = await getTeamForMember(userId, teamId);
  if (!team) return { error: 'team_not_found' as const };
  if (!isMember) return { error: 'not_member' as const };

  let beforeDate: Date | undefined;
  if (before) {
    const cursor = await prisma.message.findFirst({
      where: { id: before, teamId },
      select: { createdAt: true },
    });
    if (cursor) beforeDate = cursor.createdAt;
  }

  const messages = await prisma.message.findMany({
    where: {
      teamId,
      ...(beforeDate ? { createdAt: { lt: beforeDate } } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
    include: chatMessageInclude,
  });

  return {
    messages: messages.reverse().map(formatChatMessage),
    hasMore: messages.length === limit,
  };
}

export async function listTeamMemberIds(teamId: string): Promise<string[]> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { leaderId: true, members: { select: { userId: true } } },
  });
  if (!team) return [];
  return [...new Set([team.leaderId, ...team.members.map((member) => member.userId)])];
}

export async function getChatSender(userId: string) {
  return prisma.user.findUnique({ where: { id: userId }, select: userSummarySelect });
}
