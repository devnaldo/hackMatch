import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from './helpers';

describe('health and not-found', () => {
  it('returns a healthy payload', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('UP');
    expect(response.body.service).toBe('HackMatch API');
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const response = await request(app).get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
