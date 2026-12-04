import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import { app, auth } from './helpers';
import { prisma } from '../src/config/db';
import { createNotification, notifyTeamChat } from '../src/services/notificationService';
import { setRealtimeEmitter } from '../src/services/realtime';

const OWNER = {
  name: 'Notification Owner',
  email: 'notification-owner@example.com',
  password: 'Password123',
  college: 'Test University',
};
const STRANGER = {
  name: 'Notification Stranger',
  email: 'notification-stranger@example.com',
  password: 'Password123',
  college: 'Test University',
};

let ownerToken = '';
let ownerId = '';
let strangerToken = '';

async function register(payload: typeof OWNER) {
  const response = await request(app).post('/api/auth/register').send(payload);
  if (response.status !== 201) {
    throw new Error(`Registration failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data as { token: string; user: { _id: string } };
}

beforeAll(async () => {
  const owner = await register(OWNER);
  ownerToken = owner.token;
  ownerId = owner.user._id;
  strangerToken = (await register(STRANGER)).token;
});

afterEach(() => {
  setRealtimeEmitter(null);
});

describe('notifications', () => {
  it('requires authentication', async () => {
    expect((await request(app).get('/api/notifications')).status).toBe(401);
    expect((await request(app).get('/api/notifications/unread-count')).status).toBe(401);
    expect((await request(app).put('/api/notifications/read-all')).status).toBe(401);
  });

  it('only returns the owner notifications', async () => {
    const notification = await createNotification({
      userId: ownerId,
      type: 'join_request',
      text: 'Someone asked to join your team.',
      link: '/teams/33333333-3333-4333-8333-333333333331',
    });

    const ownerView = await request(app).get('/api/notifications').set(auth(ownerToken));
    expect(ownerView.status).toBe(200);
    expect(ownerView.body.data.notifications.map((item: { _id: string }) => item._id)).toContain(
      notification.id
    );
    expect(ownerView.body.data.unreadCount).toBe(1);
    expect(ownerView.body.data.pagination).toMatchObject({ total: 1, page: 1, limit: 20, pages: 1 });

    const strangerView = await request(app).get('/api/notifications').set(auth(strangerToken));
    expect(strangerView.status).toBe(200);
    expect(strangerView.body.data.notifications).toHaveLength(0);

    const strangerCount = await request(app)
      .get('/api/notifications/unread-count')
      .set(auth(strangerToken));
    expect(strangerCount.body.data.unreadCount).toBe(0);
  });

  it('prevents other users from marking a notification read', async () => {
    await request(app).put('/api/notifications/read-all').set(auth(ownerToken));

    const notification = await createNotification({
      userId: ownerId,
      type: 'follow',
      text: 'Someone started following you.',
    });

    const stranger = await request(app)
      .put(`/api/notifications/${notification.id}/read`)
      .set(auth(strangerToken));
    expect(stranger.status).toBe(404);

    const owner = await request(app)
      .put(`/api/notifications/${notification.id}/read`)
      .set(auth(ownerToken));
    expect(owner.status).toBe(200);
    expect(owner.body.data.isRead).toBe(true);

    const count = await request(app).get('/api/notifications/unread-count').set(auth(ownerToken));
    expect(count.body.data.unreadCount).toBe(0);
  });

  it('marks all notifications read and reports the updated count', async () => {
    await createNotification({ userId: ownerId, type: 'follow', text: 'First.' });
    await createNotification({ userId: ownerId, type: 'follow', text: 'Second.' });

    const response = await request(app).put('/api/notifications/read-all').set(auth(ownerToken));
    expect(response.status).toBe(200);
    expect(response.body.data.unreadCount).toBe(0);
    expect(response.body.data.updated).toBeGreaterThanOrEqual(2);

    const count = await request(app).get('/api/notifications/unread-count').set(auth(ownerToken));
    expect(count.body.data.unreadCount).toBe(0);
  });

  it('paginates the full notifications page', async () => {
    for (let index = 0; index < 3; index += 1) {
      await createNotification({ userId: ownerId, type: 'follow', text: `Paged ${index}` });
    }

    const first = await request(app)
      .get('/api/notifications')
      .set(auth(ownerToken))
      .query({ page: 1, limit: 2 });
    expect(first.status).toBe(200);
    expect(first.body.data.notifications).toHaveLength(2);
    expect(first.body.data.pagination.pages).toBeGreaterThanOrEqual(2);
  });

  it('groups team chat notifications per team and increments the count', async () => {
    const teamId = '33333333-3333-4333-8333-333333333331';
    const groupKey = `team_chat:${teamId}`;

    await prisma.notification.deleteMany({ where: { userId: ownerId, groupKey } });
    await notifyTeamChat({ teamId, teamName: 'Neural Sync', recipientIds: [ownerId] });
    await notifyTeamChat({ teamId, teamName: 'Neural Sync', recipientIds: [ownerId] });

    const notifications = await prisma.notification.findMany({
      where: { userId: ownerId, groupKey },
    });
    expect(notifications).toHaveLength(1);
    expect(notifications[0].count).toBe(2);
    expect(notifications[0].text).toBe('2 new messages in Neural Sync');
    expect(notifications[0].link).toBe(`/teams/${teamId}?tab=chat`);
  });

  it('skips team chat notifications while the recipient is viewing that chat', async () => {
    const teamId = '33333333-3333-4333-8333-333333333332';
    const groupKey = `team_chat:${teamId}`;

    await prisma.notification.deleteMany({ where: { userId: ownerId, groupKey } });
    setRealtimeEmitter({
      emitToUser: () => undefined,
      emitToRoom: () => undefined,
      isViewingChat: () => true,
    });

    await notifyTeamChat({ teamId, teamName: 'GreenLoop', recipientIds: [ownerId] });

    const count = await prisma.notification.count({ where: { userId: ownerId, groupKey } });
    expect(count).toBe(0);
  });

  it('creates notifications for join requests and responses', async () => {
    const team = await request(app)
      .post('/api/teams')
      .set(auth(ownerToken))
      .send({
        teamName: 'Notification Request Team',
        description: 'A team created to verify join-request notifications.',
        maxSize: 4,
      });
    expect(team.status).toBe(201);
    const teamId = team.body.data._id as string;

    const joinRequest = await request(app)
      .post('/api/requests')
      .set(auth(strangerToken))
      .send({ teamId, message: 'I would like to join.' });
    expect(joinRequest.status).toBe(201);

    const leaderNotifications = await request(app).get('/api/notifications').set(auth(ownerToken));
    const joinNotification = leaderNotifications.body.data.notifications.find(
      (item: { type: string; link: string }) =>
        item.type === 'join_request' && item.link === `/teams/${teamId}`
    );
    expect(joinNotification).toBeTruthy();
    expect(joinNotification.text).toContain(STRANGER.name);

    const accepted = await request(app)
      .put(`/api/requests/${joinRequest.body.data._id}/respond`)
      .set(auth(ownerToken))
      .send({ action: 'accept' });
    expect(accepted.status).toBe(200);

    const applicantNotifications = await request(app).get('/api/notifications').set(auth(strangerToken));
    const acceptedNotification = applicantNotifications.body.data.notifications.find(
      (item: { type: string }) => item.type === 'request_accepted'
    );
    expect(acceptedNotification).toBeTruthy();
    expect(acceptedNotification.link).toBe(`/teams/${teamId}`);

    const secondTeam = await request(app)
      .post('/api/teams')
      .set(auth(ownerToken))
      .send({
        teamName: 'Notification Decline Team',
        description: 'A second team created to verify declined request notifications.',
        maxSize: 4,
      });
    const declinedRequest = await request(app)
      .post('/api/requests')
      .set(auth(strangerToken))
      .send({ teamId: secondTeam.body.data._id });
    expect(declinedRequest.status).toBe(201);

    const declined = await request(app)
      .put(`/api/requests/${declinedRequest.body.data._id}/respond`)
      .set(auth(ownerToken))
      .send({ action: 'reject' });
    expect(declined.status).toBe(200);

    const afterDecline = await request(app).get('/api/notifications').set(auth(strangerToken));
    expect(
      afterDecline.body.data.notifications.some(
        (item: { type: string }) => item.type === 'request_rejected'
      )
    ).toBe(true);
  });
});
