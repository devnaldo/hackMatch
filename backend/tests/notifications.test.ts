import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, PRIYA_EMAIL, login } from './helpers';

const PRIYA_NOTIFICATION = '66666666-6666-4666-8666-666666666661';
const MARCUS_NOTIFICATION = '66666666-6666-4666-8666-666666666663';

describe('notifications', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/notifications');
    expect(response.status).toBe(401);
  });

  it('lists notifications for the current user', async () => {
    const token = await login(PRIYA_EMAIL);
    const response = await request(app).get('/api/notifications').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
  });

  it('marks a notification as read', async () => {
    const token = await login(PRIYA_EMAIL);
    const response = await request(app)
      .put(`/api/notifications/${PRIYA_NOTIFICATION}/read`)
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.isRead).toBe(true);
  });

  it('does not allow reading another user notification', async () => {
    const token = await login(PRIYA_EMAIL);
    const response = await request(app)
      .put(`/api/notifications/${MARCUS_NOTIFICATION}/read`)
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(404);
  });

  it('marks all notifications as read', async () => {
    const token = await login(PRIYA_EMAIL);
    const markAll = await request(app).put('/api/notifications/read-all').set('Authorization', `Bearer ${token}`);
    expect(markAll.status).toBe(200);

    const list = await request(app).get('/api/notifications').set('Authorization', `Bearer ${token}`);
    expect(list.body.data.every((notification: any) => notification.isRead === true)).toBe(true);
  });
});
