import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, PRIYA_EMAIL, login } from './helpers';

const NEURAL_TEAM_ID = '33333333-3333-4333-8333-333333333331';
const JORDAN_EMAIL = 'jordan.brooks@example.com';

let priyaToken = '';
let jordanToken = '';

beforeAll(async () => {
  priyaToken = await login(PRIYA_EMAIL);
  jordanToken = await login(JORDAN_EMAIL);
});

describe('team messages', () => {
  it('requires authentication', async () => {
    const response = await request(app).get(`/api/messages/team/${NEURAL_TEAM_ID}`);
    expect(response.status).toBe(401);
  });

  it('lets members read the history and blocks non-members', async () => {
    const member = await request(app).get(`/api/messages/team/${NEURAL_TEAM_ID}`).set('Authorization', `Bearer ${priyaToken}`);
    expect(member.status).toBe(200);
    expect(Array.isArray(member.body.data)).toBe(true);

    const outsider = await request(app).get(`/api/messages/team/${NEURAL_TEAM_ID}`).set('Authorization', `Bearer ${jordanToken}`);
    expect(outsider.status).toBe(403);
  });

  it('lets members post and blocks non-members', async () => {
    const sent = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({ teamId: NEURAL_TEAM_ID, content: 'Message from the automated test run.' });
    expect(sent.status).toBe(201);

    const blocked = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${jordanToken}`)
      .send({ teamId: NEURAL_TEAM_ID, content: 'Should not be allowed.' });
    expect(blocked.status).toBe(403);
  });

  it('rejects empty messages', async () => {
    const response = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({ teamId: NEURAL_TEAM_ID, content: '' });
    expect(response.status).toBe(400);
  });
});
