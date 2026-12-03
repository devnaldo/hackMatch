import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, PRIYA_EMAIL, MARCUS_EMAIL, login } from './helpers';

const NEURAL_TEAM_ID = '33333333-3333-4333-8333-333333333331';
const APPLICANT = { name: 'Request Applicant', email: 'requests-applicant@example.com', password: 'Password123', college: 'Test University' };
const INVITEE = { name: 'Request Invitee', email: 'requests-invitee@example.com', password: 'Password123', college: 'Test University' };

let applicantToken = '';
let applicantId = '';
let priyaToken = '';
let priyaId = '';
let marcusToken = '';
let requestId = '';

beforeAll(async () => {
  const applicant = await request(app).post('/api/auth/register').send(APPLICANT);
  applicantToken = applicant.body.data.token;
  applicantId = applicant.body.data.user._id;

  await request(app).post('/api/auth/register').send(INVITEE);

  priyaToken = await login(PRIYA_EMAIL);
  priyaId = (await request(app).get('/api/auth/me').set('Authorization', `Bearer ${priyaToken}`)).body.data._id;
  marcusToken = await login(MARCUS_EMAIL);
});

describe('team requests', () => {
  it('creates a join request to the team leader', async () => {
    const response = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ type: 'join_request', receiverId: priyaId, teamId: NEURAL_TEAM_ID, message: 'I would like to join.' });

    expect(response.status).toBe(201);
    requestId = response.body.data._id;
  });

  it('rejects duplicate pending requests', async () => {
    const response = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ type: 'join_request', receiverId: priyaId, teamId: NEURAL_TEAM_ID });
    expect(response.status).toBe(400);
  });

  it('validates request payloads', async () => {
    const response = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ type: 'nope', receiverId: priyaId, teamId: NEURAL_TEAM_ID });
    expect(response.status).toBe(400);
  });

  it('only lets the leader view team requests', async () => {
    expect((await request(app).get(`/api/requests/team/${NEURAL_TEAM_ID}`).set('Authorization', `Bearer ${applicantToken}`)).status).toBe(403);

    const leaderView = await request(app).get(`/api/requests/team/${NEURAL_TEAM_ID}`).set('Authorization', `Bearer ${priyaToken}`);
    expect(leaderView.status).toBe(200);
    expect(leaderView.body.data.some((item: any) => item._id === requestId)).toBe(true);
  });

  it('only lets the recipient respond, then adds the member', async () => {
    const forbidden = await request(app)
      .put(`/api/requests/${requestId}/respond`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ action: 'accept' });
    expect(forbidden.status).toBe(403);

    const accepted = await request(app)
      .put(`/api/requests/${requestId}/respond`)
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({ action: 'accept' });
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.status).toBe('accepted');

    const team = await request(app).get(`/api/teams/${NEURAL_TEAM_ID}`);
    expect(team.body.data.members.some((member: any) => member._id === applicantId)).toBe(true);
  });

  it('blocks non-leader invitations', async () => {
    const invitee = await request(app).get('/api/users?search=Request').set('Authorization', `Bearer ${marcusToken}`);
    expect(invitee.status).toBe(200);

    const forbidden = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${marcusToken}`)
      .send({ type: 'invitation', receiverId: '11111111-1111-4111-8111-111111111118', teamId: NEURAL_TEAM_ID });
    expect(forbidden.status).toBe(403);
  });
});
