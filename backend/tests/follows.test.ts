import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, auth } from './helpers';
import { prisma } from '../src/config/db';

const RANDOM_ID = '99999999-9999-4999-8999-999999999999';

const FOLLOWER = {
  name: 'Follow Follower',
  email: 'follow-follower@example.com',
  password: 'Password123',
  college: 'Test University',
  skills: ['React'],
};
const TARGET = {
  name: 'Follow Target',
  email: 'follow-target@example.com',
  password: 'Password123',
  college: 'Test University',
  skills: ['Python'],
};
const OTHER = {
  name: 'Follow Other',
  email: 'follow-other@example.com',
  password: 'Password123',
  college: 'Test University',
  skills: ['Go'],
};

let followerToken = '';
let followerId = '';
let targetToken = '';
let targetId = '';
let otherToken = '';

async function register(payload: typeof FOLLOWER) {
  const response = await request(app).post('/api/auth/register').send(payload);
  if (response.status !== 201) {
    throw new Error(`Registration failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data as { token: string; user: { _id: string } };
}

beforeAll(async () => {
  const follower = await register(FOLLOWER);
  followerToken = follower.token;
  followerId = follower.user._id;

  const target = await register(TARGET);
  targetToken = target.token;
  targetId = target.user._id;

  otherToken = (await register(OTHER)).token;
});

describe('follows', () => {
  it('requires authentication for follow actions and lists', async () => {
    expect((await request(app).post(`/api/users/${targetId}/follow`)).status).toBe(401);
    expect((await request(app).delete(`/api/users/${targetId}/follow`)).status).toBe(401);
    expect((await request(app).get(`/api/users/${targetId}/followers`)).status).toBe(401);
    expect((await request(app).get(`/api/users/${targetId}/following`)).status).toBe(401);
  });

  it('rejects self-follows, unknown users, and duplicates', async () => {
    const self = await request(app).post(`/api/users/${followerId}/follow`).set(auth(followerToken));
    expect(self.status).toBe(400);

    const missing = await request(app).post(`/api/users/${RANDOM_ID}/follow`).set(auth(followerToken));
    expect(missing.status).toBe(404);

    const first = await request(app).post(`/api/users/${targetId}/follow`).set(auth(followerToken));
    expect(first.status).toBe(201);
    expect(first.body.data.isFollowing).toBe(true);

    const duplicate = await request(app).post(`/api/users/${targetId}/follow`).set(auth(followerToken));
    expect(duplicate.status).toBe(400);
  });

  it('updates follower counts and exposes paginated follower/following lists', async () => {
    const targetProfile = await request(app).get(`/api/users/${targetId}`).set(auth(followerToken));
    expect(targetProfile.status).toBe(200);
    expect(targetProfile.body.data.followerCount).toBe(1);
    expect(targetProfile.body.data.isFollowing).toBe(true);

    const followerProfile = await request(app).get(`/api/users/${followerId}`).set(auth(followerToken));
    expect(followerProfile.body.data.followingCount).toBe(1);
    expect(followerProfile.body.data.isFollowing).toBe(false);

    const followers = await request(app)
      .get(`/api/users/${targetId}/followers`)
      .set(auth(targetToken))
      .query({ page: 1, limit: 1 });
    expect(followers.status).toBe(200);
    expect(followers.body.data.users).toHaveLength(1);
    expect(followers.body.data.users[0]._id).toBe(followerId);
    expect(followers.body.data.pagination).toMatchObject({ total: 1, page: 1, limit: 1, pages: 1 });

    const following = await request(app)
      .get(`/api/users/${followerId}/following`)
      .set(auth(followerToken));
    expect(following.status).toBe(200);
    expect(following.body.data.users.map((user: { _id: string }) => user._id)).toContain(targetId);
  });

  it('notifies the followed user', async () => {
    const notifications = await request(app).get('/api/notifications').set(auth(targetToken));
    expect(notifications.status).toBe(200);
    const follow = notifications.body.data.notifications.find(
      (notification: { type: string }) => notification.type === 'follow'
    );
    expect(follow).toBeTruthy();
    expect(follow.text).toContain(FOLLOWER.name);
    expect(follow.link).toBe(`/profile/${followerId}`);
  });

  it('supports the people "only people I follow" filter', async () => {
    const response = await request(app)
      .get('/api/users')
      .set(auth(followerToken))
      .query({ following: 'true', limit: 100 });
    expect(response.status).toBe(200);
    const ids = response.body.data.users.map((user: { _id: string }) => user._id);
    expect(ids).toContain(targetId);
    expect(ids).not.toContain(followerId);

    const otherView = await request(app)
      .get('/api/users')
      .set(auth(otherToken))
      .query({ following: 'true', limit: 100 });
    expect(otherView.body.data.users).toHaveLength(0);
  });

  it('unfollows idempotently and updates counts', async () => {
    const removed = await request(app).delete(`/api/users/${targetId}/follow`).set(auth(followerToken));
    expect(removed.status).toBe(200);
    expect(removed.body.data).toEqual({ isFollowing: false, removed: true });

    const again = await request(app).delete(`/api/users/${targetId}/follow`).set(auth(followerToken));
    expect(again.status).toBe(200);
    expect(again.body.data.removed).toBe(false);

    const profile = await request(app).get(`/api/users/${targetId}`).set(auth(followerToken));
    expect(profile.body.data.followerCount).toBe(0);
    expect(profile.body.data.isFollowing).toBe(false);
  });

  it('cascades follows when a user is deleted', async () => {
    const created = await request(app).post(`/api/users/${targetId}/follow`).set(auth(otherToken));
    expect(created.status).toBe(201);

    await prisma.user.delete({ where: { id: targetId } });

    const remaining = await prisma.follow.count({
      where: { OR: [{ followerId: targetId }, { followingId: targetId }] },
    });
    expect(remaining).toBe(0);
  });
});
