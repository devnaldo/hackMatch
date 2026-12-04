import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { app, auth } from './helpers';
import { prisma } from '../src/config/db';
import {
  MAX_MESSAGE_LENGTH,
  RATE_LIMIT_MAX,
  getChatHistory,
  resetChatRateLimits,
  sendChatMessage,
} from '../src/services/chatService';
import { setRealtimeEmitter } from '../src/services/realtime';

const LEADER = {
  name: 'Chat Leader',
  email: 'chat-leader@example.com',
  password: 'Password123',
  college: 'Test University',
};
const MEMBER = {
  name: 'Chat Member',
  email: 'chat-member@example.com',
  password: 'Password123',
  college: 'Test University',
};
const OUTSIDER = {
  name: 'Chat Outsider',
  email: 'chat-outsider@example.com',
  password: 'Password123',
  college: 'Test University',
};

const RANDOM_ID = '99999999-9999-4999-8999-999999999999';

let leaderToken = '';
let leaderId = '';
let memberToken = '';
let memberId = '';
let outsiderToken = '';
let teamId = '';

async function register(payload: typeof LEADER) {
  const response = await request(app).post('/api/auth/register').send(payload);
  if (response.status !== 201) {
    throw new Error(`Registration failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data as { token: string; user: { _id: string } };
}

beforeAll(async () => {
  const leader = await register(LEADER);
  leaderToken = leader.token;
  leaderId = leader.user._id;

  const member = await register(MEMBER);
  memberToken = member.token;
  memberId = member.user._id;

  outsiderToken = (await register(OUTSIDER)).token;

  const team = await request(app)
    .post('/api/teams')
    .set(auth(leaderToken))
    .send({
      teamName: 'Chat Test Team',
      description: 'A team created to test the real-time chat service.',
      maxSize: 4,
    });
  expect(team.status).toBe(201);
  teamId = team.body.data._id;

  await prisma.teamMember.create({ data: { teamId, userId: memberId } });
});

beforeEach(() => {
  resetChatRateLimits();
  setRealtimeEmitter(null);
});

afterEach(() => {
  setRealtimeEmitter(null);
});

describe('chat service', () => {
  it('rejects unknown teams, non-members, empty messages, and long messages', async () => {
    await expect(sendChatMessage(leaderId, RANDOM_ID, 'Hello')).resolves.toMatchObject({
      ok: false,
      code: 'team_not_found',
    });

    await expect(sendChatMessage(leaderId, teamId, '   ')).resolves.toMatchObject({
      ok: false,
      code: 'empty',
    });

    await expect(
      sendChatMessage(leaderId, teamId, 'x'.repeat(MAX_MESSAGE_LENGTH + 1))
    ).resolves.toMatchObject({ ok: false, code: 'too_long' });

    const outsider = await register({
      name: 'Chat Outsider Two',
      email: 'chat-outsider-two@example.com',
      password: 'Password123',
      college: 'Test University',
    });
    await expect(sendChatMessage(outsider.user._id, teamId, 'Hello')).resolves.toMatchObject({
      ok: false,
      code: 'not_member',
    });
  });

  it('persists trimmed messages for team members', async () => {
    const result = await sendChatMessage(leaderId, teamId, '  Hello team  ');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.message.content).toBe('Hello team');
    expect(result.message.sender?._id).toBe(leaderId);
    expect(result.message.teamId).toBe(teamId);

    const stored = await prisma.message.findUnique({ where: { id: result.message._id } });
    expect(stored?.content).toBe('Hello team');
  });

  it('rate limits a user after five messages in the window', async () => {
    for (let index = 0; index < RATE_LIMIT_MAX; index += 1) {
      const result = await sendChatMessage(memberId, teamId, `Message ${index}`);
      expect(result.ok).toBe(true);
    }

    const blocked = await sendChatMessage(memberId, teamId, 'One too many');
    expect(blocked).toMatchObject({ ok: false, code: 'rate_limit' });

    resetChatRateLimits();
    const allowedAgain = await sendChatMessage(memberId, teamId, 'After reset');
    expect(allowedAgain.ok).toBe(true);
  });

  it('loads the newest page first and older messages before a cursor', async () => {
    const historyTeam = await request(app)
      .post('/api/teams')
      .set(auth(leaderToken))
      .send({
        teamName: 'Chat History Team',
        description: 'A separate team used to keep history assertions deterministic.',
        maxSize: 4,
      });
    expect(historyTeam.status).toBe(201);
    const historyTeamId = historyTeam.body.data._id as string;

    resetChatRateLimits();
    for (let index = 0; index < RATE_LIMIT_MAX; index += 1) {
      const result = await sendChatMessage(leaderId, historyTeamId, `History ${index}`);
      expect(result.ok).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }

    const newest = await getChatHistory(leaderId, historyTeamId, undefined, 2);
    expect('messages' in newest).toBe(true);
    if (!('messages' in newest)) return;
    expect(newest.messages).toHaveLength(2);
    expect(newest.messages.map((message) => message.content)).toEqual(['History 3', 'History 4']);
    expect(newest.hasMore).toBe(true);

    const older = await getChatHistory(leaderId, historyTeamId, newest.messages[0]._id, 50);
    expect('messages' in older).toBe(true);
    if (!('messages' in older)) return;
    expect(older.messages.map((message) => message.content)).toEqual([
      'History 0',
      'History 1',
      'History 2',
    ]);

    const outsiderId = (await prisma.user.findUnique({ where: { email: 'chat-outsider@example.com' } }))?.id;
    const denied = await getChatHistory(outsiderId || RANDOM_ID, historyTeamId);
    expect(denied).toEqual({ error: 'not_member' });

    const missing = await getChatHistory(leaderId, RANDOM_ID);
    expect(missing).toEqual({ error: 'team_not_found' });
  });

  it('creates a grouped chat notification for other members', async () => {
    const groupKey = `team_chat:${teamId}`;
    await prisma.notification.deleteMany({ where: { userId: leaderId, groupKey } });

    const first = await sendChatMessage(memberId, teamId, 'First ping');
    const second = await sendChatMessage(memberId, teamId, 'Second ping');
    expect(first.ok && second.ok).toBe(true);

    const notifications = await prisma.notification.findMany({ where: { userId: leaderId, groupKey } });
    expect(notifications).toHaveLength(1);
    expect(notifications[0].count).toBe(2);
    expect(notifications[0].text).toBe('2 new messages in Chat Test Team');
  });

  it('does not notify a member who is viewing the chat', async () => {
    const groupKey = `team_chat:${teamId}`;
    await prisma.notification.deleteMany({ where: { userId: leaderId, groupKey } });
    setRealtimeEmitter({
      emitToUser: () => undefined,
      emitToRoom: () => undefined,
      isViewingChat: (userId, viewedTeamId) => userId === leaderId && viewedTeamId === teamId,
    });

    const result = await sendChatMessage(memberId, teamId, 'While you were watching');
    expect(result.ok).toBe(true);

    const count = await prisma.notification.count({ where: { userId: leaderId, groupKey } });
    expect(count).toBe(0);
  });
});

describe('chat history API', () => {
  it('requires authentication and membership', async () => {
    expect((await request(app).get(`/api/teams/${teamId}/messages`)).status).toBe(401);
    expect(
      (await request(app).get(`/api/teams/${teamId}/messages`).set(auth(outsiderToken))).status
    ).toBe(403);
    expect(
      (await request(app).get(`/api/teams/${teamId}/messages`).set(auth(leaderToken))).status
    ).toBe(200);
    expect(
      (await request(app).get(`/api/teams/${RANDOM_ID}/messages`).set(auth(leaderToken))).status
    ).toBe(404);
  });

  it('returns formatted messages for members', async () => {
    const response = await request(app)
      .get(`/api/teams/${teamId}/messages`)
      .set(auth(memberToken))
      .query({ limit: 50 });
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data.messages)).toBe(true);
    expect(response.body.data.messages.length).toBeGreaterThan(0);
    expect(response.body.data.messages[0]).toMatchObject({
      teamId,
      type: 'text',
    });
    expect(response.body.data.messages[0].sender).toHaveProperty('name');
  });

  it('broadcasts chat:removed when a leader disbands the team', async () => {
    const team = await request(app)
      .post('/api/teams')
      .set(auth(leaderToken))
      .send({
        teamName: 'Chat Disband Team',
        description: 'A short-lived team used to verify chat cleanup on disband.',
        maxSize: 4,
      });
    expect(team.status).toBe(201);
    const disbandId = team.body.data._id as string;

    const events: { room: string; event: string; payload: unknown }[] = [];
    setRealtimeEmitter({
      emitToUser: () => undefined,
      emitToRoom: (room, event, payload) => {
        events.push({ room, event, payload });
      },
      isViewingChat: () => false,
    });

    const removed = await request(app).delete(`/api/teams/${disbandId}`).set(auth(leaderToken));
    expect(removed.status).toBe(200);
    expect(events).toContainEqual(
      expect.objectContaining({
        room: `team:${disbandId}`,
        event: 'chat:removed',
        payload: expect.objectContaining({ teamId: disbandId }),
      })
    );
  });

  it('revokes chat access immediately when a member leaves', async () => {
    const userEvents: { userId: string; event: string; payload: unknown }[] = [];
    setRealtimeEmitter({
      emitToUser: (userId, event, payload) => {
        userEvents.push({ userId, event, payload });
      },
      emitToRoom: () => undefined,
      isViewingChat: () => false,
    });

    const left = await request(app).delete(`/api/teams/${teamId}/leave`).set(auth(memberToken));
    expect(left.status).toBe(200);
    expect(userEvents).toContainEqual(
      expect.objectContaining({
        userId: memberId,
        event: 'chat:removed',
        payload: expect.objectContaining({ teamId }),
      })
    );

    expect(
      (await request(app).get(`/api/teams/${teamId}/messages`).set(auth(memberToken))).status
    ).toBe(403);
    await expect(sendChatMessage(memberId, teamId, 'After leaving')).resolves.toMatchObject({
      ok: false,
      code: 'not_member',
    });

    const leaderLeave = await request(app)
      .delete(`/api/teams/${teamId}/leave`)
      .set(auth(leaderToken));
    expect(leaderLeave.status).toBe(400);
    expect((await request(app).delete(`/api/teams/${teamId}/leave`).set(auth(outsiderToken))).status).toBe(400);
  });
});
