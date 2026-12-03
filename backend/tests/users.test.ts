import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, PRIYA_EMAIL } from './helpers';

const RANDOM_ID = '99999999-9999-4999-8999-999999999999';

function webpDataUrl(size = 64) {
  const buffer = Buffer.alloc(size, 7);
  buffer.write('RIFF', 0, 'ascii');
  buffer.write('WEBP', 8, 'ascii');
  return `data:image/webp;base64,${buffer.toString('base64')}`;
}

let token = '';
let userId = '';

beforeAll(async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Avatar Tester',
    email: 'avatar-tester@example.com',
    password: 'Password123',
    college: 'Test University',
    skills: ['React'],
  });
  token = response.body.data.token;
  userId = response.body.data.user._id;
});

describe('users', () => {
  it('requires authentication for people, profiles, and avatars', async () => {
    expect((await request(app).get('/api/users')).status).toBe(401);
    expect((await request(app).get(`/api/users/${userId}`)).status).toBe(401);
    expect((await request(app).get(`/api/users/${userId}/avatar`)).status).toBe(401);
  });

  it('lists users with pagination and filters, without avatar payloads', async () => {
    const response = await request(app).get('/api/users?limit=5').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.users).toHaveLength(5);
    expect(response.body.data.pagination.limit).toBe(5);
    expect(response.body.data.users[0].avatar).toBeUndefined();
    expect(response.body.data.users[0].email).toBeUndefined();

    const filtered = await request(app).get('/api/users?skill=Flutter&limit=50').set('Authorization', `Bearer ${token}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.users.every((user: any) => user.skills.includes('Flutter'))).toBe(true);

    const searched = await request(app).get('/api/users?search=Priya').set('Authorization', `Bearer ${token}`);
    expect(searched.body.data.users.some((user: any) => user.name === 'Priya Menon')).toBe(true);

    const available = await request(app).get('/api/users?available=true&experience=advanced&limit=50').set('Authorization', `Bearer ${token}`);
    expect(available.body.data.users.every((user: any) => user.isAvailable && user.experience === 'advanced')).toBe(true);
  });

  it('returns a public profile and validates ids', async () => {
    const priya = await request(app).get('/api/users?search=Priya').set('Authorization', `Bearer ${token}`);
    const id = priya.body.data.users[0]._id;

    const response = await request(app).get(`/api/users/${id}`).set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe('Priya Menon');
    expect(response.body.data.email).toBeUndefined();
    expect(response.body.data.githubUrl).toBeTypeOf('string');

    expect((await request(app).get('/api/users/not-a-uuid').set('Authorization', `Bearer ${token}`)).status).toBe(400);
    expect((await request(app).get(`/api/users/${RANDOM_ID}`).set('Authorization', `Bearer ${token}`)).status).toBe(404);
  });

  it('updates a profile', async () => {
    const response = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Avatar Tester Updated',
        college: 'Test University',
        bio: 'A short bio.',
        skills: ['React', 'TypeScript'],
        experience: 'intermediate',
        isAvailable: false,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe('Avatar Tester Updated');
    expect(response.body.data.email).toBe('avatar-tester@example.com');
    expect(response.body.data.isAvailable).toBe(false);
  });

  it('stores a valid WEBP avatar and serves it as an image', async () => {
    const response = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatar: webpDataUrl() });

    expect(response.status).toBe(200);
    expect(response.body.data.hasAvatar).toBe(true);
    expect(response.body.data.avatar).toBeUndefined();

    const image = await request(app).get(`/api/users/${userId}/avatar`).set('Authorization', `Bearer ${token}`);
    expect(image.status).toBe(200);
    expect(image.headers['content-type']).toContain('image/webp');
    expect(image.headers['cache-control']).toContain('max-age');
    expect(Number(image.headers['content-length'])).toBe(64);
  });

  it('rejects non-WEBP, malformed and oversized avatars', async () => {
    const png = `data:image/png;base64,${Buffer.alloc(32, 1).toString('base64')}`;
    const oversized = webpDataUrl(150 * 1024 + 1);

    for (const avatar of [png, 'https://example.com/avatar.webp', oversized]) {
      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({ avatar });
      expect(response.status).toBe(400);
      expect(response.body.errors[0].message).toContain('WEBP');
    }
  });

  it('removes an avatar and returns 404 afterwards', async () => {
    const removed = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatar: null });
    expect(removed.status).toBe(200);
    expect(removed.body.data.hasAvatar).toBe(false);

    expect((await request(app).get(`/api/users/${userId}/avatar`).set('Authorization', `Bearer ${token}`)).status).toBe(404);
  });

  it('requires authentication to update a profile', async () => {
    const response = await request(app).put('/api/users/profile').send({ name: 'Nope' });
    expect(response.status).toBe(401);
  });

  it('still serves the seeded user list', async () => {
    const response = await request(app).get(`/api/users?search=${encodeURIComponent('Priya')}`).set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.users[0].name).toBe('Priya Menon');
    expect(PRIYA_EMAIL).toBe('priya.menon@example.com');
  });
});
