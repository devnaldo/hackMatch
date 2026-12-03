import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from './helpers';

const NOVA_ID = '22222222-2222-4222-8222-222222222221';
const LEDGER_TEAM_ID = '33333333-3333-4333-8333-333333333333';
const RANDOM_ID = '99999999-9999-4999-8999-999999999999';

const LEADER = { name: 'Team Leader', email: 'teams-leader@example.com', password: 'Password123', college: 'Test University' };
const MEMBER = { name: 'Team Member', email: 'teams-member@example.com', password: 'Password123', college: 'Test University' };
const OUTSIDER = { name: 'Team Outsider', email: 'teams-outsider@example.com', password: 'Password123', college: 'Test University' };

let leaderToken = '';
let memberToken = '';
let outsiderToken = '';
let teamId = '';

async function register(payload: typeof LEADER) {
  const response = await request(app).post('/api/auth/register').send(payload);
  return response.body.data.token as string;
}

beforeAll(async () => {
  leaderToken = await register(LEADER);
  memberToken = await register(MEMBER);
  outsiderToken = await register(OUTSIDER);
});

describe('teams', () => {
  it('lists teams with pagination shape and filters by hackathon', async () => {
    const response = await request(app).get('/api/teams');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data.teams)).toBe(true);
    expect(response.body.data.pagination).toBeTypeOf('object');

    const filtered = await request(app).get(`/api/teams?hackathonId=${NOVA_ID}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.teams.some((team: any) => team.teamName === 'Neural Sync')).toBe(true);
  });

  it('creates a team and fetches it by id', async () => {
    const created = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ teamName: 'Test Builders', description: 'A team created during the test suite.', maxSize: 3, requiredSkills: ['React'], tags: ['Web'] });

    expect(created.status).toBe(201);
    teamId = created.body.data._id;

    const fetched = await request(app).get(`/api/teams/${teamId}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.teamName).toBe('Test Builders');
  });

  it('rejects invalid team payloads', async () => {
    const response = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ teamName: 'ab', description: 'short' });
    expect(response.status).toBe(400);
  });

  it('lets a user join, prevents duplicates, and rejects joining a full team', async () => {
    const join = await request(app).post(`/api/teams/${teamId}/join`).set('Authorization', `Bearer ${memberToken}`);
    expect(join.status).toBe(200);

    const duplicate = await request(app).post(`/api/teams/${teamId}/join`).set('Authorization', `Bearer ${memberToken}`);
    expect(duplicate.status).toBe(400);

    const full = await request(app).post(`/api/teams/${LEDGER_TEAM_ID}/join`).set('Authorization', `Bearer ${outsiderToken}`);
    expect(full.status).toBe(400);
  });

  it('enforces leader-only updates', async () => {
    const forbidden = await request(app)
      .put(`/api/teams/${teamId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ description: 'Trying to edit without permission.' });
    expect(forbidden.status).toBe(403);

    const ok = await request(app)
      .put(`/api/teams/${teamId}`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ description: 'Updated by the team leader during tests.' });
    expect(ok.status).toBe(200);
  });

  it('enforces member-removal rules and supports leaving', async () => {
    const leaderMemberId = (await request(app).get('/api/auth/me').set('Authorization', `Bearer ${leaderToken}`)).body.data._id;
    const memberId = (await request(app).get('/api/auth/me').set('Authorization', `Bearer ${memberToken}`)).body.data._id;

    const outsiderRemove = await request(app)
      .delete(`/api/teams/${teamId}/members/${leaderMemberId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(outsiderRemove.status).toBe(403);

    const removeLeader = await request(app)
      .delete(`/api/teams/${teamId}/members/${leaderMemberId}`)
      .set('Authorization', `Bearer ${leaderToken}`);
    expect(removeLeader.status).toBe(400);

    const removed = await request(app)
      .delete(`/api/teams/${teamId}/members/${memberId}`)
      .set('Authorization', `Bearer ${leaderToken}`);
    expect(removed.status).toBe(200);

    await request(app).post(`/api/teams/${teamId}/join`).set('Authorization', `Bearer ${memberToken}`);
    const leave = await request(app).post(`/api/teams/${teamId}/leave`).set('Authorization', `Bearer ${memberToken}`);
    expect(leave.status).toBe(200);

    const leaveAgain = await request(app).post(`/api/teams/${teamId}/leave`).set('Authorization', `Bearer ${memberToken}`);
    expect(leaveAgain.status).toBe(400);
  });

  it('returns 400 for an invalid id and 404 for a missing team', async () => {
    expect((await request(app).get('/api/teams/not-a-uuid')).status).toBe(400);
    expect((await request(app).get(`/api/teams/${RANDOM_ID}`)).status).toBe(404);
  });
});
