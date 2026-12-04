import request from 'supertest';
import { createApp } from '../src/app';

export const app = createApp();

export const DEMO_PASSWORD = 'Demo1234!';
export const AISHA_EMAIL = 'aisha.rahman@hackmatch.dev';
export const PRIYA_EMAIL = 'priya.menon@example.com';
export const MARCUS_EMAIL = 'marcus.lee@example.com';
export const ADMIN_EMAIL = 'admin@hackmatch.dev';

export async function login(email: string, password: string = DEMO_PASSWORD): Promise<string> {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  if (response.status !== 200) {
    throw new Error(`Login failed for ${email}: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data.token as string;
}

export function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}
