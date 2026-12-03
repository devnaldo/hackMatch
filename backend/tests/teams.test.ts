import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, auth } from './helpers';

const NOVA_ID = '22222222-2222-4222-8222-222222222221';
const NEURAL_TEAM_ID = '33333333-3333-4333-8333-333333333331';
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
  return response.body.data;
}

beforeAll(async () => {
  leaderToken = (await register(LEADER)).token;
  memberToken = (await register(MEMBER)).token;
  outsiderToken = (await register(OUTSIDER)).token;
});

describe('teams', () => {
  it('requires authentication for team lists and details', async () => {
    expect((await request(app).get('/api/teams')).status).toBe(401);
    expect((await request(app).get(`/api/teams/${NEURAL_TEAM_ID}`)).status).toBe(401);
  });

  it('lists teams with pagination and filters', async () => {
    const response = await request(app).get('/api/teams').set(auth(leaderToken));
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data.teams)).toBe(true);
    expect(response.body.data.pagination).toBeTypeOf('object');
    expect(response.body.data.teams[0].members).toBeUndefined();

    const byHackathon = await request(app).get(`/api/teams?hackathonId=${NOVA_ID}`).set(auth(leaderToken));
    expect(byHackathon.body.data.teams.some((team: any) => team.teamName === 'Neural Sync')).toBe(true);

    const bySkill = await request(app).get('/api/teams?skill=Flutter').set(auth(leaderToken));
    expect(bySkill.body.data.teams.every((team: any) => team.requiredSkills.includes('Flutter'))).toBe(true);

    const byMember = await request(app).get('/api/teams?memberId=11111111-1111-4111-8111-111111111112&limit=50').set(auth(leaderToken));
    expect(byMember.body.data.teams.map((team: any) => team.teamName)).toEqual(
      expect.arrayContaining(['Neural Sync', 'CareBridge AI'])
    );
  });

  it('creates a team and fetches its details', async () => {
    const created = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        teamName: 'Test Builders',
        description: 'A team created during the test suite.',
        maxSize: 3,
        requiredSkills: ['React'],
        hackathonId: NOVA_ID,
      });

    expect(created.status).toBe(201);
    teamId = created.body.data._id;
    expect(created.body.data.memberCount).toBe(1);
    expect(created.body.data.leader.name).toBe(LEADER.name);

    const fetched = await request(app).get(`/api/teams/${teamId}`).set(auth(leaderToken));
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.teamName).toBe('Test Builders');
    expect(fetched.body.data.members).toHaveLength(1);
    expect(fetched.body.data.members[0].avatar).toBeUndefined();
  });

  it('rejects invalid team payloads', async () => {
    const response = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ teamName: 'ab', description: 'short' });
    expect(response.status).toBe(400);
  });

  it('rejects unknown hackathons', async () => {
    const response = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ teamName: 'Orphan Team', description: 'A valid description.', hackathonId: RANDOM_ID });
    expect(response.status).toBe(400);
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
    expect(ok.body.data.description).toContain('Updated by the team leader');
  });

  it('only lets the leader disband a team', async () => {
    const forbidden = await request(app).delete(`/api/teams/${teamId}`).set('Authorization', `Bearer ${outsiderToken}`);
    expect(forbidden.status).toBe(403);

    const removed = await request(app).delete(`/api/teams/${teamId}`).set('Authorization', `Bearer ${leaderToken}`);
    expect(removed.status).toBe(200);

    expect((await request(app).get(`/api/teams/${teamId}`).set(auth(leaderToken))).status).toBe(404);
  });

  it('returns 400 for an invalid id and 404 for a missing team', async () => {
    expect((await request(app).get('/api/teams/not-a-uuid').set(auth(leaderToken))).status).toBe(400);
    expect((await request(app).get(`/api/teams/${RANDOM_ID}`).set(auth(leaderToken))).status).toBe(404);
    expect((await request(app).get(`/api/teams/${NEURAL_TEAM_ID}`).set(auth(leaderToken))).status).toBe(200);
  });
});
