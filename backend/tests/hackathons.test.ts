import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, PRIYA_EMAIL, auth, login } from './helpers';

const NOVA_ID = '22222222-2222-4222-8222-222222222221';
const RANDOM_ID = '99999999-9999-4999-8999-999999999999';

let token = '';

beforeAll(async () => {
  token = await login(PRIYA_EMAIL);
});

describe('hackathons', () => {
  it('requires authentication for the full list and details', async () => {
    expect((await request(app).get('/api/hackathons')).status).toBe(401);
    expect((await request(app).get(`/api/hackathons/${NOVA_ID}`)).status).toBe(401);
  });

  it('lists seeded hackathons with pagination', async () => {
    const response = await request(app).get('/api/hackathons').set(auth(token));
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data.hackathons)).toBe(true);
    expect(response.body.data.hackathons.length).toBeGreaterThanOrEqual(6);
    expect(response.body.data.pagination.total).toBeGreaterThanOrEqual(6);
    expect(response.body.data.hackathons[0].rules).toBeUndefined();
  });

  it('paginates and searches', async () => {
    const firstPage = await request(app).get('/api/hackathons?limit=2&page=1').set(auth(token));
    expect(firstPage.body.data.hackathons).toHaveLength(2);
    expect(firstPage.body.data.pagination.pages).toBeGreaterThan(1);

    const search = await request(app).get('/api/hackathons?search=NovaHack').set(auth(token));
    expect(search.status).toBe(200);
    expect(search.body.data.hackathons[0].title).toBe('NovaHack 2027');
  });

  it('filters to upcoming hackathons only', async () => {
    const response = await request(app).get('/api/hackathons?upcoming=true&limit=100').set(auth(token));
    expect(response.status).toBe(200);
    const today = new Date().toISOString().slice(0, 10);
    for (const hackathon of response.body.data.hackathons) {
      expect(hackathon.date >= today).toBe(true);
    }
  });

  it('filters by tag and mode', async () => {
    const response = await request(app).get('/api/hackathons?tag=AI&mode=online&limit=100').set(auth(token));
    expect(response.status).toBe(200);
    expect(response.body.data.hackathons.length).toBeGreaterThan(0);
    for (const hackathon of response.body.data.hackathons) {
      expect(hackathon.tags.join(' ').toLowerCase()).toContain('ai');
      expect(hackathon.mode).toBe('online');
    }
  });

  it('returns a hackathon by id', async () => {
    const response = await request(app).get(`/api/hackathons/${NOVA_ID}`).set(auth(token));
    expect(response.status).toBe(200);
    expect(response.body.data.title).toBe('NovaHack 2027');
    expect(response.body.data.rules).toBeTypeOf('string');
  });

  it('exposes a bounded public upcoming preview without private details', async () => {
    const response = await request(app).get('/api/hackathons/upcoming?limit=3');
    expect(response.status).toBe(200);
    expect(response.body.data.hackathons).toHaveLength(3);
    expect(response.body.data.hackathons[0].rules).toBeUndefined();
    expect(response.body.data.hackathons[0].registrationLink).toBeUndefined();
    expect(response.body.data.hackathons[0].description).toBeUndefined();
    expect(response.body.data.hackathons[0].prizePool).toBeUndefined();

    const today = new Date().toISOString().slice(0, 10);
    for (const hackathon of response.body.data.hackathons) {
      expect(hackathon.date >= today).toBe(true);
      expect(Object.keys(hackathon).sort()).toEqual([
        '_id', 'title', 'date', 'registrationDeadline', 'location', 'tags',
      ].sort());
    }
  });

  it('rejects public preview limits over six', async () => {
    expect((await request(app).get('/api/hackathons/upcoming?limit=50')).status).toBe(400);
  });

  it('returns 400 for an invalid id and 404 for a missing one', async () => {
    expect((await request(app).get('/api/hackathons/not-a-uuid').set(auth(token))).status).toBe(400);
    expect((await request(app).get(`/api/hackathons/${RANDOM_ID}`).set(auth(token))).status).toBe(404);
  });

  it('toggles registration for an authenticated user', async () => {
    const first = await request(app)
      .post(`/api/hackathons/${NOVA_ID}/register`)
      .set('Authorization', `Bearer ${token}`);
    expect(first.status).toBe(200);
    expect(first.body.data.isRegistered).toBeTypeOf('boolean');

    const second = await request(app)
      .post(`/api/hackathons/${NOVA_ID}/register`)
      .set('Authorization', `Bearer ${token}`);
    expect(second.status).toBe(200);
    expect(second.body.data.isRegistered).toBe(!first.body.data.isRegistered);
  });

  it('requires authentication to register', async () => {
    const response = await request(app).post(`/api/hackathons/${NOVA_ID}/register`);
    expect(response.status).toBe(401);
  });
});
