import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from './helpers';

const AUTHOR = { name: 'Idea Author', email: 'ideas-author@example.com', password: 'Password123', college: 'Test University' };
const OTHER = { name: 'Idea Other', email: 'ideas-other@example.com', password: 'Password123', college: 'Test University' };
const RANDOM_ID = '99999999-9999-4999-8999-999999999999';

let authorToken = '';
let otherToken = '';
let otherId = '';
let ideaId = '';

beforeAll(async () => {
  const author = await request(app).post('/api/auth/register').send(AUTHOR);
  authorToken = author.body.data.token;
  const other = await request(app).post('/api/auth/register').send(OTHER);
  otherToken = other.body.data.token;
  otherId = other.body.data.user._id;
});

describe('project ideas', () => {
  it('lists and filters seeded ideas', async () => {
    const response = await request(app).get('/api/ideas');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(7);

    const filtered = await request(app).get('/api/ideas?domain=AI');
    expect(filtered.status).toBe(200);
    for (const idea of filtered.body.data) {
      expect(idea.domain).toBe('AI');
    }
  });

  it('creates an idea', async () => {
    const response = await request(app)
      .post('/api/ideas')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ title: 'Test Idea Board', domain: 'Web', description: 'A project idea created during the automated test run.', tags: ['React'] });

    expect(response.status).toBe(201);
    ideaId = response.body.data._id;
  });

  it('rejects invalid idea payloads', async () => {
    const response = await request(app)
      .post('/api/ideas')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ title: 'ab', domain: 'NotADomain', description: 'short' });
    expect(response.status).toBe(400);
  });

  it('toggles an upvote', async () => {
    const first = await request(app).post(`/api/ideas/${ideaId}/like`).set('Authorization', `Bearer ${otherToken}`);
    expect(first.status).toBe(200);
    expect(first.body.data.upvotes).toContain(otherId);

    const second = await request(app).post(`/api/ideas/${ideaId}/like`).set('Authorization', `Bearer ${otherToken}`);
    expect(second.status).toBe(200);
    expect(second.body.data.upvotes).not.toContain(otherId);
  });

  it('only lets the author or an admin delete an idea', async () => {
    const forbidden = await request(app).delete(`/api/ideas/${ideaId}`).set('Authorization', `Bearer ${otherToken}`);
    expect(forbidden.status).toBe(403);

    const deleted = await request(app).delete(`/api/ideas/${ideaId}`).set('Authorization', `Bearer ${authorToken}`);
    expect(deleted.status).toBe(200);

    expect((await request(app).post(`/api/ideas/${RANDOM_ID}/like`).set('Authorization', `Bearer ${authorToken}`)).status).toBe(404);
  });
});
