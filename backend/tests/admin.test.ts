import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, ADMIN_EMAIL, PRIYA_EMAIL, login } from './helpers';

const TARGET = { name: 'Ban Target', email: 'admin-target@example.com', password: 'Password123', college: 'Test University' };

let adminToken = '';
let priyaToken = '';
let adminId = '';
let targetId = '';

beforeAll(async () => {
  adminToken = await login(ADMIN_EMAIL);
  priyaToken = await login(PRIYA_EMAIL);
  adminId = (await request(app).get('/api/auth/me').set('Authorization', `Bearer ${adminToken}`)).body.data._id;

  const target = await request(app).post('/api/auth/register').send(TARGET);
  targetId = target.body.data.user._id;
});

describe('admin', () => {
  it('blocks non-admins', async () => {
    expect((await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${priyaToken}`)).status).toBe(403);
    expect((await request(app).get('/api/admin/users').set('Authorization', `Bearer ${priyaToken}`)).status).toBe(403);
  });

  it('returns aggregate stats for admins', async () => {
    const response = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(response.status).toBe(200);
    expect(response.body.data.stats.totalUsers).toBeGreaterThan(0);
    expect(Array.isArray(response.body.data.stats.domainStats)).toBe(true);
    expect(Array.isArray(response.body.data.stats.hackathonStats)).toBe(true);
  });

  it('lists users with private fields for admins', async () => {
    const response = await request(app).get('/api/admin/users?limit=5').set('Authorization', `Bearer ${adminToken}`);
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data.users)).toBe(true);
    expect(response.body.data.users[0].email).toBeTypeOf('string');
  });

  it('bans, blocks login, then unbans a user', async () => {
    const banned = await request(app).put(`/api/admin/users/${targetId}/ban`).set('Authorization', `Bearer ${adminToken}`);
    expect(banned.status).toBe(200);
    expect(banned.body.data.isBanned).toBe(true);

    const blockedLogin = await request(app).post('/api/auth/login').send({ email: TARGET.email, password: TARGET.password });
    expect(blockedLogin.status).toBe(403);

    const unbanned = await request(app).put(`/api/admin/users/${targetId}/ban`).set('Authorization', `Bearer ${adminToken}`);
    expect(unbanned.status).toBe(200);
    expect(unbanned.body.data.isBanned).toBe(false);
  });

  it('protects admin accounts and supports deletion', async () => {
    expect((await request(app).delete(`/api/admin/users/${adminId}`).set('Authorization', `Bearer ${adminToken}`)).status).toBe(400);
    expect((await request(app).delete(`/api/admin/users/${targetId}`).set('Authorization', `Bearer ${priyaToken}`)).status).toBe(403);

    const deleted = await request(app).delete(`/api/admin/users/${targetId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);
  });
});
