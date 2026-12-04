import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import request from 'supertest';
import { app, auth, login, PRIYA_EMAIL } from './helpers';
import { prisma } from '../src/config/db';
import {
  SYNC_STATE_ID,
  fetchHackClubEvents,
  getHackathonNews,
  getSyncStatus,
  normalizeHackClubEvent,
  storeExternalHackathons,
  syncHackathons,
  type FetchLike,
  type NormalizedExternalHackathon,
} from '../src/services/hackathonSyncService';

const TEST_SOURCE = 'test-source';
const createdIds: string[] = [];

function externalItem(overrides: Partial<NormalizedExternalHackathon> = {}): NormalizedExternalHackathon {
  return {
    source: TEST_SOURCE,
    externalId: 'test-event-1',
    title: 'Test Event',
    organizer: 'Test Org',
    description: 'A test event used to exercise the sync service.',
    date: '2027-03-01',
    endDate: '2027-03-02',
    registrationDeadline: '2027-02-20',
    location: 'Test City',
    city: 'Test City',
    mode: 'offline',
    prizePool: 'See official site',
    tags: ['Hackathon', 'Test City'],
    websiteUrl: 'https://example.com/event',
    sourceUrl: 'https://example.com/source',
    ...overrides,
  };
}

function fakeFetch(payload: unknown, ok = true): FetchLike {
  return async () => ({
    ok,
    status: ok ? 200 : 500,
    json: async () => payload,
  });
}

afterEach(async () => {
  if (createdIds.length) {
    await prisma.hackathon.deleteMany({ where: { id: { in: createdIds.splice(0) } } });
  }
});

describe('hackathon normalizer', () => {
  it('normalizes a virtual Hack Club event', () => {
    const event = normalizeHackClubEvent({
      id: 'virtual-1',
      name: '  Virtual Build Weekend ',
      start: '2027-03-01T12:00:00.000Z',
      end: '2027-03-03T12:00:00.000Z',
      virtual: true,
      website: 'https://example.com/virtual',
    });
    expect(event).toMatchObject({
      source: 'hackclub',
      externalId: 'virtual-1',
      title: 'Virtual Build Weekend',
      date: '2027-03-01',
      endDate: '2027-03-03',
      location: 'Online',
      city: 'Online',
      mode: 'online',
      websiteUrl: 'https://example.com/virtual',
    });
    expect(event?.tags).toContain('Online');
  });

  it('normalizes a hybrid event with a city', () => {
    const event = normalizeHackClubEvent({
      id: 'hybrid-1',
      name: 'Hybrid Hack',
      start: '2027-04-01',
      hybrid: true,
      city: 'Berlin',
      state: 'Berlin',
      country: 'Germany',
    });
    expect(event).toMatchObject({
      mode: 'hybrid',
      location: 'Berlin, Germany',
      city: 'Berlin',
      websiteUrl: '',
    });
  });

  it('rejects events without an id, name, or valid date', () => {
    expect(normalizeHackClubEvent(null)).toBeNull();
    expect(normalizeHackClubEvent({ id: 'x', name: 'No date' })).toBeNull();
    expect(normalizeHackClubEvent({ name: 'No id', start: '2027-01-01' })).toBeNull();
    expect(normalizeHackClubEvent({ id: 'x', name: 'Bad date', start: 'not-a-date' })).toBeNull();
  });

  it('parses the Hack Club payload and ignores invalid rows', async () => {
    const events = await fetchHackClubEvents(
      fakeFetch([
        { id: 'a', name: 'Good Event', start: '2027-01-01' },
        { id: 'b', name: 'Bad Event', start: 'not-a-date' },
      ])
    );
    expect(events).toHaveLength(1);
    expect(events[0].externalId).toBe('a');
  });

  it('reports a non-200 source response', async () => {
    await expect(fetchHackClubEvents(fakeFetch({}, false))).rejects.toThrow('HTTP 500');
  });
});

describe('hackathon import and edit protection', () => {
  it('dedupes by source and external id', async () => {
    const first = await storeExternalHackathons([externalItem()]);
    expect(first).toEqual({ created: 1, updated: 0, skipped: 0 });

    const rows = await prisma.hackathon.findMany({
      where: { source: TEST_SOURCE, externalId: 'test-event-1' },
    });
    expect(rows).toHaveLength(1);
    createdIds.push(rows[0].id);

    const second = await storeExternalHackathons([
      externalItem({ title: 'Test Event Updated', tags: ['Hackathon', 'Updated'] }),
    ]);
    expect(second).toEqual({ created: 0, updated: 1, skipped: 0 });

    const updated = await prisma.hackathon.findUnique({ where: { id: rows[0].id } });
    expect(updated?.title).toBe('Test Event Updated');
    expect(updated?.isExternal).toBe(true);
    expect(updated?.source).toBe(TEST_SOURCE);
    expect(updated?.externalId).toBe('test-event-1');
  });

  it('never overwrites a hackathon an admin created or edited', async () => {
    const adminRow = await prisma.hackathon.create({
      data: {
        title: 'Admin Owned Event',
        organizer: 'HackMatch',
        description: 'Created by an admin and must not be overwritten by a sync.',
        date: '2027-03-01',
        registrationDeadline: '2027-02-20',
        location: 'Test City',
        city: 'Test City',
        mode: 'offline',
        prizePool: 'See official site',
        tags: '[]',
        source: TEST_SOURCE,
        externalId: 'admin-owned-1',
        isExternal: true,
        isEditedByAdmin: true,
      },
    });
    createdIds.push(adminRow.id);

    const result = await storeExternalHackathons([
      externalItem({ externalId: 'admin-owned-1', title: 'Overwritten Title' }),
    ]);
    expect(result).toEqual({ created: 0, updated: 0, skipped: 1 });

    const stored = await prisma.hackathon.findUnique({ where: { id: adminRow.id } });
    expect(stored?.title).toBe('Admin Owned Event');
  });

  it('isolates a failing source and still records sync status', async () => {
    const result = await syncHackathons({
      fetchImpl: async () => {
        throw new Error('source offline');
      },
    });
    expect(result.created).toBe(0);
    expect(result.errors[0]).toContain('Hack Club');
    expect(result.errors[0]).toContain('source offline');

    const status = await getSyncStatus();
    expect(status.lastSyncAt).toBeTruthy();
    expect(status.lastError).toContain('source offline');
  });

  it('syncs successfully through the shared fetch path', async () => {
    const result = await syncHackathons({
      fetchImpl: fakeFetch([
        {
          id: 'sync-test-1',
          name: 'Sync Test Event',
          start: '2027-05-01',
          end: '2027-05-02',
          virtual: true,
          website: 'https://example.com/sync',
        },
      ]),
    });
    expect(result.errors).toEqual([]);
    expect(result.created).toBeGreaterThanOrEqual(1);

    const rows = await prisma.hackathon.findMany({
      where: { source: 'hackclub', externalId: 'sync-test-1' },
    });
    expect(rows).toHaveLength(1);
    createdIds.push(rows[0].id);
    expect(rows[0].isExternal).toBe(true);
    expect(rows[0].sourceUrl).toBe('https://hackathons.hackclub.com/');

    const status = await prisma.syncState.findUnique({ where: { id: SYNC_STATE_ID } });
    expect(status?.lastError).toBeNull();
  });
});

describe('hackathon news', () => {
  it('maps verified dev.to articles and filters invalid rows', async () => {
    const items = await getHackathonNews({
      force: true,
      fetchImpl: fakeFetch([
        { title: 'First article', url: 'https://dev.to/one', published_timestamp: '2027-01-01T00:00:00Z' },
        { title: 'Missing url' },
        { title: 'Bad url', url: 'javascript:alert(1)' },
        { title: 'Second article', url: 'https://dev.to/two', published_timestamp: '' },
      ]),
    });
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ title: 'First article', source: 'DEV Community' });
  });

  it('returns an empty list when the news source fails', async () => {
    const items = await getHackathonNews({
      force: true,
      fetchImpl: async () => {
        throw new Error('news offline');
      },
    });
    expect(items).toEqual([]);
  });
});

describe('hackathon filters', () => {
  let token = '';
  beforeAll(async () => {
    token = await login(PRIYA_EMAIL);
  });

  it('filters by mode, city, and search', async () => {
    const online = await request(app)
      .get('/api/hackathons')
      .set(auth(token))
      .query({ mode: 'online', limit: 100 });
    expect(online.status).toBe(200);
    expect(online.body.data.hackathons.length).toBeGreaterThan(0);
    expect(online.body.data.hackathons.every((item: { mode: string }) => item.mode === 'online')).toBe(true);

    const berlin = await request(app)
      .get('/api/hackathons')
      .set(auth(token))
      .query({ city: 'Berlin, Germany', limit: 100 });
    expect(berlin.status).toBe(200);
    expect(berlin.body.data.hackathons.length).toBeGreaterThanOrEqual(2);
    expect(
      berlin.body.data.hackathons.every((item: { city: string }) => item.city === 'Berlin, Germany')
    ).toBe(true);

    const search = await request(app)
      .get('/api/hackathons')
      .set(auth(token))
      .query({ search: 'NovaHack', limit: 100 });
    expect(search.status).toBe(200);
    expect(search.body.data.hackathons).toHaveLength(1);
    expect(search.body.data.hackathons[0].title).toBe('NovaHack 2027');
  });

  it('exposes city options and hides news gracefully', async () => {
    const cities = await request(app).get('/api/hackathons/cities');
    expect(cities.status).toBe(200);
    expect(cities.body.data.cities).toContain('Berlin, Germany');
    expect(cities.body.data.cities).toContain('Online');

    const news = await request(app).get('/api/hackathons/news');
    expect(news.status).toBe(200);
    expect(Array.isArray(news.body.data.items)).toBe(true);
  });
});
