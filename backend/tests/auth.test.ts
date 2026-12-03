import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app, AISHA_EMAIL, DEMO_PASSWORD, login } from './helpers';

describe('auth', () => {
  const email = 'auth-new-user@example.com';

  it('registers a new user and returns a token', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Auth New User',
      email,
      password: 'Password123',
      college: 'Test University',
      experience: 'intermediate',
      skills: ['React', 'Node.js'],
    });

    expect(response.status).toBe(201);
    expect(response.body.data.token).toBeTypeOf('string');
    expect(response.body.data.user.email).toBe(email);
    expect(response.body.data.user.hasAvatar).toBe(false);
    expect(response.body.data.user.password).toBeUndefined();
  });

  it('rejects a duplicate email', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Again',
      email,
      password: 'Password123',
      college: 'Test University',
    });
    expect(response.status).toBe(400);
  });

  it('rejects invalid registration payloads', async () => {
    const response = await request(app).post('/api/auth/register').send({ email: 'bad' });
    expect(response.status).toBe(400);
    expect(response.body.errors.length).toBeGreaterThan(0);
  });

  it('logs in with valid credentials', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: AISHA_EMAIL, password: DEMO_PASSWORD });
    expect(response.status).toBe(200);
    expect(response.body.data.token).toBeTypeOf('string');
    expect(response.body.data.user.email).toBe(AISHA_EMAIL);
  });

  it('rejects a wrong password', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: AISHA_EMAIL, password: 'wrong-password' });
    expect(response.status).toBe(401);
  });

  it('rejects /me without a token', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
  });

  it('rejects an invalid token', async () => {
    const response = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-token');
    expect(response.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign({ id: 'x', email: AISHA_EMAIL, role: 'user' }, process.env.JWT_SECRET as string, {
      expiresIn: '-10s',
    });
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(response.status).toBe(401);
  });

  it('returns the current user for a valid token', async () => {
    const token = await login(AISHA_EMAIL);
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.email).toBe(AISHA_EMAIL);
    expect(response.body.data.password).toBeUndefined();
  });
});
