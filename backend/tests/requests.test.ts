import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, PRIYA_EMAIL, MARCUS_EMAIL, login } from './helpers';

const NEURAL_TEAM_ID = '33333333-3333-4333-8333-333333333331';
const RANDOM_ID = '99999999-9999-4999-8999-999999999999';

const LEADER = { name: 'Journey Leader', email: 'journey-leader@example.com', password: 'Password123', college: 'Test University' };
const APPLICANT = { name: 'Journey Applicant', email: 'journey-applicant@example.com', password: 'Password123', college: 'Test University' };

let leaderToken = '';
let applicantToken = '';
let applicantId = '';
let teamId = '';
let requestId = '';

beforeAll(async () => {
  const leader = await request(app).post('/api/auth/register').send(LEADER);
  leaderToken = leader.body.data.token;

  const applicant = await request(app).post('/api/auth/register').send(APPLICANT);
  applicantToken = applicant.body.data.token;
  applicantId = applicant.body.data.user._id;

  const team = await request(app)
    .post('/api/teams')
    .set('Authorization', `Bearer ${leaderToken}`)
    .send({ teamName: 'Journey Team', description: 'A team used for the full join-request journey.', maxSize: 3 });
  teamId = team.body.data._id;
});

describe('team requests', () => {
  it('limits personal status to the authenticated applicant', async () => {
    expect((await request(app).get(`/api/requests/team/${teamId}/mine`)).status).toBe(401);
    const empty = await request(app).get(`/api/requests/team/${teamId}/mine`).set('Authorization', `Bearer ${applicantToken}`);
    expect(empty.status).toBe(200);
    expect(empty.body.data.status).toBeNull();
    expect(empty.body.data.sender).toBeUndefined();
    expect((await request(app).get('/api/requests/team/not-a-uuid/mine').set('Authorization', `Bearer ${applicantToken}`)).status).toBe(400);
    expect((await request(app).get('/api/requests/team/99999999-9999-4999-8999-999999999999/mine').set('Authorization', `Bearer ${applicantToken}`)).status).toBe(404);
  });

  it('walks the core journey: sign up, create team, request to join, accept', async () => {
    const created = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ teamId, message: 'I would like to join.' });
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe('pending');
    expect(created.body.data.type).toBe('join_request');
    requestId = created.body.data._id;
    const pending = await request(app).get(`/api/requests/team/${teamId}/mine`).set('Authorization', `Bearer ${applicantToken}`);
    expect(pending.body.data.status).toBe('pending');
    const otherUser = await request(app).get(`/api/requests/team/${teamId}/mine`).set('Authorization', `Bearer ${leaderToken}`);
    expect(otherUser.body.data.status).toBeNull();

    const received = await request(app)
      .get('/api/requests?direction=received&status=pending')
      .set('Authorization', `Bearer ${leaderToken}`);
    expect(received.status).toBe(200);
    expect(received.body.data.some((item: any) => item._id === requestId)).toBe(true);

    const forbidden = await request(app)
      .put(`/api/requests/${requestId}/respond`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ action: 'accept' });
    expect(forbidden.status).toBe(403);

    const accepted = await request(app)
      .put(`/api/requests/${requestId}/respond`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ action: 'accept' });
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.status).toBe('accepted');
    const own = await request(app).get(`/api/requests/team/${teamId}/mine`).set('Authorization', `Bearer ${applicantToken}`);
    expect(own.body.data.status).toBe('accepted');

    const team = await request(app).get(`/api/teams/${teamId}`).set('Authorization', `Bearer ${leaderToken}`);
    expect(team.body.data.members.some((member: any) => member._id === applicantId)).toBe(true);

    const twice = await request(app)
      .put(`/api/requests/${requestId}/respond`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ action: 'accept' });
    expect(twice.status).toBe(400);
  });

  it('shows declined status to the applicant on later visits', async () => {
    const team = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ teamName: 'Decline Test Team', description: 'A team for testing declined applications.' });
    const id = team.body.data._id;
    const join = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ teamId: id });
    expect(join.status).toBe(201);
    const declined = await request(app)
      .put(`/api/requests/${join.body.data._id}/respond`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ action: 'reject' });
    expect(declined.status).toBe(200);
    const own = await request(app).get(`/api/requests/team/${id}/mine`).set('Authorization', `Bearer ${applicantToken}`);
    expect(own.body.data.status).toBe('rejected');
  });

  it('rejects duplicate, self and invalid requests', async () => {
    const duplicate = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ teamId });
    expect(duplicate.status).toBe(400);

    const ownTeam = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ teamId });
    expect(ownTeam.status).toBe(400);

    const invalid = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ teamId: 'not-a-uuid' });
    expect(invalid.status).toBe(400);

    const missing = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ teamId: '99999999-9999-4999-8999-999999999998' });
    expect(missing.status).toBe(404);
  });

  it('lets only the leader list a team’s pending requests', async () => {
    const seeded = await request(app).get(`/api/requests/team/${NEURAL_TEAM_ID}`).set('Authorization', `Bearer ${applicantToken}`);
    expect(seeded.status).toBe(403);

    const token = await login(PRIYA_EMAIL);
    const leaderView = await request(app).get(`/api/requests/team/${NEURAL_TEAM_ID}`).set('Authorization', `Bearer ${token}`);
    expect(leaderView.status).toBe(200);
    expect(leaderView.body.data.some((item: any) => item.sender.name === 'Yuki Tanaka')).toBe(true);
  });

  it('returns sent requests for the current user', async () => {
    const token = await login(MARCUS_EMAIL);
    const response = await request(app).get('/api/requests?direction=sent').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('validates request query parameters', async () => {
    const token = await login(PRIYA_EMAIL);
    const response = await request(app).get('/api/requests?direction=sideways').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(400);
  });
});
