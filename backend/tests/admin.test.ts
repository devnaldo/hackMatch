import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import request from 'supertest';
import { app, auth, login, ADMIN_EMAIL } from './helpers';
import { prisma } from '../src/config/db';
import { setRealtimeEmitter } from '../src/services/realtime';

const RANDOM_ID = '99999999-9999-4999-8999-999999999999';

const NEWCOMER = {
  name: 'Admin Newcomer',
  email: 'admin-newcomer@example.com',
  password: 'Password123',
  college: 'Test University',
};

const LEADER = {
  name: 'Admin Team Leader',
  email: 'admin-team-leader@example.com',
  password: 'Password123',
  college: 'Test University',
};

let adminToken = '';
let adminId = '';
let newcomerToken = '';
let newcomerId = '';
let leaderToken = '';

async function register(payload: typeof NEWCOMER) {
  const response = await request(app).post('/api/auth/register').send(payload);
  if (response.status !== 201) {
    throw new Error(`Registration failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data as { token: string; user: { _id: string } };
}

const createdHackathonIds: string[] = [];
const createdSyncIds: string[] = [];

beforeAll(async () => {
  adminToken = await login(ADMIN_EMAIL);
  const me = await request(app).get('/api/auth/me').set(auth(adminToken));
  adminId = me.body.data._id;

  const newcomer = await register(NEWCOMER);
  newcomerToken = newcomer.token;
  newcomerId = newcomer.user._id;

  leaderToken = (await register(LEADER)).token;
});

afterAll(async () => {
  if (createdHackathonIds.length) {
    await prisma.hackathon.deleteMany({ where: { id: { in: createdHackathonIds.splice(0) } } });
  }
  if (createdSyncIds.length) {
    await prisma.hackathon.deleteMany({ where: { id: { in: createdSyncIds.splice(0) } } });
  }
  vi.unstubAllGlobals();
});

afterEach(() => {
  setRealtimeEmitter(null);
});

describe('admin authorization', () => {
  it('requires authentication and rejects non-admins on every route', async () => {
    expect((await request(app).get('/api/admin/users')).status).toBe(401);

    const requests: [string, string][] = [
      ['get', '/api/admin/hackathons'],
      ['post', '/api/admin/hackathons'],
      ['put', `/api/admin/hackathons/${RANDOM_ID}`],
      ['delete', `/api/admin/hackathons/${RANDOM_ID}`],
      ['post', '/api/admin/hackathons/sync'],
      ['get', '/api/admin/hackathons/sync-status'],
      ['get', '/api/admin/teams'],
      ['delete', `/api/admin/teams/${RANDOM_ID}`],
      ['get', '/api/admin/users'],
      ['delete', `/api/admin/users/${RANDOM_ID}`],
      ['post', `/api/admin/users/${RANDOM_ID}/promote`],
      ['post', `/api/admin/users/${RANDOM_ID}/demote`],
      ['get', '/api/admin/audit'],
    ];

    for (const [method, url] of requests) {
      const response = await (
        method === 'get'
          ? request(app).get(url)
          : method === 'post'
            ? request(app).post(url)
            : method === 'put'
              ? request(app).put(url)
              : request(app).delete(url)
      ).set(auth(newcomerToken));

      expect(response.status, `${method.toUpperCase()} ${url}`).toBe(403);
    }
  });

  it('checks the database role even with a valid token', async () => {
    await prisma.user.update({ where: { id: newcomerId }, data: { role: 'admin' } });
    expect((await request(app).get('/api/admin/users').set(auth(newcomerToken))).status).toBe(200);

    await prisma.user.update({ where: { id: newcomerId }, data: { role: 'user' } });
    expect((await request(app).get('/api/admin/users').set(auth(newcomerToken))).status).toBe(403);
  });
});

describe('admin hackathons', () => {
  it('creates, searches, updates, hides, and deletes a hackathon with audit entries', async () => {
    const created = await request(app)
      .post('/api/admin/hackathons')
      .set(auth(adminToken))
      .send({
        title: 'Admin Created Summit',
        description: 'A hackathon created through the admin panel for verification.',
        date: '2027-08-01',
        endDate: '2027-08-03',
        registrationDeadline: '2027-07-20',
        mode: 'hybrid',
        city: 'Lisbon',
        websiteUrl: 'https://example.com/admin-summit',
        prizePool: '$5,000',
        organizer: 'Admin Team',
        tags: ['Test', 'Lisbon'],
        isActive: true,
      });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      title: 'Admin Created Summit',
      city: 'Lisbon',
      mode: 'hybrid',
      isExternal: false,
      isEditedByAdmin: true,
    });
    const hackathonId = created.body.data._id as string;
    createdHackathonIds.push(hackathonId);

    const search = await request(app)
      .get('/api/admin/hackathons')
      .set(auth(adminToken))
      .query({ search: 'Admin Created Summit' });
    expect(search.status).toBe(200);
    expect(search.body.data.hackathons.map((item: { _id: string }) => item._id)).toContain(hackathonId);

    const updated = await request(app)
      .put(`/api/admin/hackathons/${hackathonId}`)
      .set(auth(adminToken))
      .send({ title: 'Admin Created Summit v2', isActive: false });
    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe('Admin Created Summit v2');
    expect(updated.body.data.isActive).toBe(false);

    const detail = await request(app).get(`/api/hackathons/${hackathonId}`).set(auth(adminToken));
    expect(detail.status).toBe(200);
    expect(detail.body.data.isActive).toBe(false);

    const publicList = await request(app)
      .get('/api/hackathons')
      .set(auth(adminToken))
      .query({ search: 'Admin Created Summit v2' });
    expect(publicList.status).toBe(200);
    expect(publicList.body.data.hackathons).toHaveLength(0);

    const adminList = await request(app)
      .get('/api/admin/hackathons')
      .set(auth(adminToken))
      .query({ search: 'Admin Created Summit v2' });
    expect(adminList.body.data.hackathons).toHaveLength(1);
    expect(adminList.body.data.hackathons[0].isActive).toBe(false);

    const audit = await request(app).get('/api/admin/audit').set(auth(adminToken));
    expect(audit.status).toBe(200);
    expect(audit.body.data.length).toBeLessThanOrEqual(50);
    expect(
      audit.body.data.some(
        (entry: { action: string; targetId: string }) =>
          entry.action === 'hackathon.create' && entry.targetId === hackathonId
      )
    ).toBe(true);

    const removed = await request(app)
      .delete(`/api/admin/hackathons/${hackathonId}`)
      .set(auth(adminToken));
    expect(removed.status).toBe(200);
    createdHackathonIds.splice(createdHackathonIds.indexOf(hackathonId), 1);
    expect((await request(app).get(`/api/hackathons/${hackathonId}`).set(auth(adminToken))).status).toBe(404);
  });

  it('validates hackathon payloads', async () => {
    const invalid = await request(app)
      .post('/api/admin/hackathons')
      .set(auth(adminToken))
      .send({ title: 'x', description: 'short', date: 'nope', registrationDeadline: 'nope', mode: 'online' });
    expect(invalid.status).toBe(400);
  });

  it('runs "sync now", stores imported rows, and reports status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => [
          {
            id: 'admin-sync-test-1',
            name: 'Admin Sync Test Event',
            start: '2027-09-01',
            virtual: true,
          },
        ],
      }))
    );

    const sync = await request(app)
      .post('/api/admin/hackathons/sync')
      .set(auth(adminToken));
    expect(sync.status).toBe(200);
    expect(sync.body.data.created).toBeGreaterThanOrEqual(1);
    expect(sync.body.data.errors).toEqual([]);
    expect(sync.body.data.status.lastSyncAt).toBeTruthy();

    const imported = await prisma.hackathon.findFirst({
      where: { source: 'hackclub', externalId: 'admin-sync-test-1' },
    });
    expect(imported?.isExternal).toBe(true);
    if (imported) createdSyncIds.push(imported.id);

    const status = await request(app)
      .get('/api/admin/hackathons/sync-status')
      .set(auth(adminToken));
    expect(status.status).toBe(200);
    expect(status.body.data.lastSyncAt).toBeTruthy();

    vi.unstubAllGlobals();
  });
});

describe('admin teams and users', () => {
  it('lists, searches, and deletes teams', async () => {
    const team = await request(app)
      .post('/api/teams')
      .set(auth(leaderToken))
      .send({
        teamName: 'Admin Delete Team',
        description: 'A team created so an admin can delete it during verification.',
        maxSize: 4,
      });
    expect(team.status).toBe(201);
    const teamId = team.body.data._id as string;

    const search = await request(app)
      .get('/api/admin/teams')
      .set(auth(adminToken))
      .query({ search: 'Admin Delete Team' });
    expect(search.status).toBe(200);
    expect(search.body.data.teams.map((item: { _id: string }) => item._id)).toContain(teamId);

    const removed = await request(app).delete(`/api/admin/teams/${teamId}`).set(auth(adminToken));
    expect(removed.status).toBe(200);
    expect((await request(app).get(`/api/teams/${teamId}`).set(auth(leaderToken))).status).toBe(404);

    const audit = await request(app).get('/api/admin/audit').set(auth(adminToken));
    expect(
      audit.body.data.some(
        (entry: { action: string; targetId: string }) =>
          entry.action === 'team.delete' && entry.targetId === teamId
      )
    ).toBe(true);
  });

  it('lists users with moderation fields', async () => {
    const response = await request(app)
      .get('/api/admin/users')
      .set(auth(adminToken))
      .query({ search: NEWCOMER.email });
    expect(response.status).toBe(200);
    expect(response.body.data.users).toHaveLength(1);
    expect(response.body.data.users[0]).toMatchObject({
      _id: newcomerId,
      email: NEWCOMER.email,
      role: 'user',
    });
    expect(response.body.data.users[0]).toHaveProperty('teamsLed');
    expect(response.body.data.users[0]).toHaveProperty('followerCount');
  });

  it('enforces the last-admin rule for demote and delete', async () => {
    const demoteSelf = await request(app)
      .post(`/api/admin/users/${adminId}/demote`)
      .set(auth(adminToken));
    expect(demoteSelf.status).toBe(400);

    const deleteSelf = await request(app)
      .delete(`/api/admin/users/${adminId}`)
      .set(auth(adminToken));
    expect(deleteSelf.status).toBe(400);
  });

  it('promotes and demotes users without ever removing the last admin', async () => {
    const promote = await request(app)
      .post(`/api/admin/users/${newcomerId}/promote`)
      .set(auth(adminToken));
    expect(promote.status).toBe(200);
    expect(promote.body.data.role).toBe('admin');

    const demoteOriginal = await request(app)
      .post(`/api/admin/users/${adminId}/demote`)
      .set(auth(adminToken));
    expect(demoteOriginal.status).toBe(200);

    expect((await request(app).get('/api/admin/users').set(auth(adminToken))).status).toBe(403);

    const lastDemote = await request(app)
      .post(`/api/admin/users/${newcomerId}/demote`)
      .set(auth(newcomerToken));
    expect(lastDemote.status).toBe(400);

    const lastDelete = await request(app)
      .delete(`/api/admin/users/${newcomerId}`)
      .set(auth(newcomerToken));
    expect(lastDelete.status).toBe(400);

    const restore = await request(app)
      .post(`/api/admin/users/${adminId}/promote`)
      .set(auth(newcomerToken));
    expect(restore.status).toBe(200);

    const demoteNewcomer = await request(app)
      .post(`/api/admin/users/${newcomerId}/demote`)
      .set(auth(newcomerToken));
    expect(demoteNewcomer.status).toBe(200);

    expect((await request(app).get('/api/admin/users').set(auth(adminToken))).status).toBe(200);
    expect((await request(app).get('/api/admin/users').set(auth(newcomerToken))).status).toBe(403);

    const audit = await request(app).get('/api/admin/audit').set(auth(adminToken));
    expect(
      audit.body.data.some(
        (entry: { action: string; targetId: string }) =>
          entry.action === 'user.promote' && entry.targetId === newcomerId
      )
    ).toBe(true);
    expect(
      audit.body.data.some(
        (entry: { action: string; targetId: string }) =>
          entry.action === 'user.demote' && entry.targetId === newcomerId
      )
    ).toBe(true);
  });

  it('deletes a user and disconnects their open sockets', async () => {
    const disconnected: string[] = [];
    setRealtimeEmitter({
      emitToUser: () => undefined,
      emitToRoom: () => undefined,
      isViewingChat: () => false,
      disconnectUser: (userId) => {
        disconnected.push(userId);
      },
    });

    const removed = await request(app)
      .delete(`/api/admin/users/${newcomerId}`)
      .set(auth(adminToken));
    expect(removed.status).toBe(200);
    expect(disconnected).toContain(newcomerId);
    expect(await prisma.user.findUnique({ where: { id: newcomerId } })).toBeNull();

    const audit = await request(app).get('/api/admin/audit').set(auth(adminToken));
    expect(
      audit.body.data.some(
        (entry: { action: string; targetId: string }) =>
          entry.action === 'user.delete' && entry.targetId === newcomerId
      )
    ).toBe(true);
  });
});
