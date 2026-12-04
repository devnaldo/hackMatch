import { prisma } from '../config/db';
import { cache } from '../config/cache';

export const SYNC_STATE_ID = 'hackathons';
export const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 15000;
const MAX_EXTERNAL_EVENTS = 100;

const HACK_CLUB_URL = 'https://hackathons.hackclub.com/api/events/upcoming';
const DEV_TO_NEWS_URL = 'https://dev.to/api/articles?tag=hackathon&per_page=8&top=30';
const NEWS_CACHE_KEY = 'hackathon_news';

export type FetchLike = (
  input: string,
  init?: { signal?: AbortSignal; headers?: Record<string, string> }
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export interface NormalizedExternalHackathon {
  source: string;
  externalId: string;
  title: string;
  organizer: string;
  description: string;
  date: string;
  endDate: string;
  registrationDeadline: string;
  location: string;
  city: string;
  mode: 'online' | 'offline' | 'hybrid';
  prizePool: string;
  tags: string[];
  websiteUrl: string;
  sourceUrl: string;
}

function dateOnly(value: unknown): string {
  if (typeof value !== 'string') return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function clean(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

export function normalizeHackClubEvent(event: unknown): NormalizedExternalHackathon | null {
  if (!event || typeof event !== 'object') return null;
  const raw = event as Record<string, unknown>;
  const externalId = clean(raw.id, 120);
  const title = clean(raw.name, 140);
  const date = dateOnly(raw.start);
  if (!externalId || !title || !date) return null;

  const city = clean(raw.city, 80);
  const state = clean(raw.state, 80);
  const country = clean(raw.country, 80);
  const isVirtual = raw.virtual === true;
  const isHybrid = raw.hybrid === true;
  const mode: NormalizedExternalHackathon['mode'] = isVirtual ? 'online' : isHybrid ? 'hybrid' : 'offline';
  const place = [...new Set([city, state, country].filter(Boolean))].join(', ');
  const location = isVirtual ? 'Online' : place || 'In person';
  const websiteUrl = typeof raw.website === 'string' && /^https?:\/\//i.test(raw.website) ? raw.website : '';

  return {
    source: 'hackclub',
    externalId,
    title,
    organizer: 'Hack Club',
    description: `${title} is an upcoming hackathon listed by Hack Club. Check the official site for schedule, eligibility, and prizes.`,
    date,
    endDate: dateOnly(raw.end),
    registrationDeadline: date,
    location,
    city: isVirtual ? 'Online' : city || 'In person',
    mode,
    prizePool: 'See official site',
    tags: [...new Set(['Hackathon', isVirtual ? 'Online' : 'In person', ...(city ? [city] : [])])],
    websiteUrl,
    sourceUrl: 'https://hackathons.hackclub.com/',
  };
}

export async function fetchHackClubEvents(fetchImpl: FetchLike = fetch): Promise<NormalizedExternalHackathon[]> {
  const response = await fetchImpl(HACK_CLUB_URL, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Hack Club source returned HTTP ${response.status}.`);
  }
  const payload = await response.json();
  if (!Array.isArray(payload)) throw new Error('Hack Club source returned an unexpected response.');
  return payload
    .map(normalizeHackClubEvent)
    .filter((item): item is NormalizedExternalHackathon => Boolean(item))
    .slice(0, MAX_EXTERNAL_EVENTS);
}

export interface SyncSummary {
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
  lastSyncAt: string | null;
  durationMs: number;
}

export async function storeExternalHackathons(items: NormalizedExternalHackathon[]) {
  let created = 0;
  let updated = 0;
  let skipped = 0;
  const now = new Date();

  for (const item of items) {
    try {
      const existing = await prisma.hackathon.findUnique({
        where: { source_externalId: { source: item.source, externalId: item.externalId } },
        select: { id: true, isEditedByAdmin: true },
      });

      if (existing?.isEditedByAdmin) {
        skipped += 1;
        continue;
      }

      const data = {
        title: item.title,
        organizer: item.organizer,
        description: item.description,
        date: item.date,
        endDate: item.endDate || null,
        registrationDeadline: item.registrationDeadline,
        location: item.location,
        city: item.city,
        mode: item.mode,
        prizePool: item.prizePool,
        minTeamSize: 1,
        maxTeamSize: 4,
        tags: JSON.stringify(item.tags),
        websiteUrl: item.websiteUrl || null,
        registrationLink: item.websiteUrl || null,
        source: item.source,
        sourceUrl: item.sourceUrl,
        externalId: item.externalId,
        isExternal: true,
        isActive: true,
        updatedAt: now,
      };

      if (existing) {
        await prisma.hackathon.update({ where: { id: existing.id }, data });
        updated += 1;
      } else {
        await prisma.hackathon.create({ data });
        created += 1;
      }
    } catch (error) {
      skipped += 1;
      if (process.env.NODE_ENV !== 'test') {
        console.error('Skipped an imported hackathon:', error instanceof Error ? error.message : error);
      }
    }
  }

  return { created, updated, skipped };
}

export async function syncHackathons(options: { fetchImpl?: FetchLike } = {}): Promise<SyncSummary> {
  const started = Date.now();
  const errors: string[] = [];
  let created = 0;
  let updated = 0;
  let skipped = 0;

  try {
    const events = await fetchHackClubEvents(options.fetchImpl);
    const result = await storeExternalHackathons(events);
    created = result.created;
    updated = result.updated;
    skipped = result.skipped;
  } catch (error) {
    errors.push(`Hack Club: ${error instanceof Error ? error.message : 'source unavailable'}`);
  }

  const finished = new Date();
  const durationMs = Date.now() - started;
  const state = await prisma.syncState.upsert({
    where: { id: SYNC_STATE_ID },
    create: {
      id: SYNC_STATE_ID,
      lastSyncAt: finished,
      lastError: errors.length ? errors.join('; ').slice(0, 500) : null,
      lastDurationMs: durationMs,
    },
    update: {
      lastSyncAt: finished,
      lastError: errors.length ? errors.join('; ').slice(0, 500) : null,
      lastDurationMs: durationMs,
    },
  });

  await cache.delPattern('hackathons_query');
  await cache.delPattern('hackathons_upcoming');

  return {
    created,
    updated,
    skipped,
    errors,
    lastSyncAt: state.lastSyncAt?.toISOString() ?? null,
    durationMs,
  };
}

export async function getSyncStatus() {
  const state = await prisma.syncState.findUnique({ where: { id: SYNC_STATE_ID } });
  return {
    lastSyncAt: state?.lastSyncAt?.toISOString() ?? null,
    lastError: state?.lastError ?? '',
    lastDurationMs: state?.lastDurationMs ?? null,
  };
}

export async function maybeSyncOnStartup(): Promise<SyncSummary | null> {
  const state = await prisma.syncState.findUnique({ where: { id: SYNC_STATE_ID } });
  const lastSync = state?.lastSyncAt?.getTime() ?? 0;
  if (Date.now() - lastSync < SYNC_INTERVAL_MS) return null;
  return syncHackathons();
}

export interface NewsItem {
  title: string;
  url: string;
  publishedAt: string;
  source: string;
}

export async function getHackathonNews(options: { fetchImpl?: FetchLike; force?: boolean } = {}): Promise<NewsItem[]> {
  if (!options.force) {
    const cached = await cache.get<NewsItem[]>(NEWS_CACHE_KEY);
    if (cached) return cached;
  }

  try {
    const fetchImpl: FetchLike = options.fetchImpl || fetch;
    const response = await fetchImpl(DEV_TO_NEWS_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) throw new Error(`News source returned HTTP ${response.status}.`);
    const payload = await response.json();
    if (!Array.isArray(payload)) throw new Error('News source returned an unexpected response.');

    const items: NewsItem[] = payload
      .map((article) => {
        if (!article || typeof article !== 'object') return null;
        const raw = article as Record<string, unknown>;
        const title = clean(raw.title, 160);
        const url = typeof raw.url === 'string' && /^https?:\/\//i.test(raw.url) ? raw.url : '';
        if (!title || !url) return null;
        return {
          title,
          url,
          publishedAt: typeof raw.published_timestamp === 'string' ? raw.published_timestamp : '',
          source: 'DEV Community',
        };
      })
      .filter((item): item is NewsItem => Boolean(item))
      .slice(0, 8);

    await cache.set(NEWS_CACHE_KEY, items, 15 * 60);
    return items;
  } catch (error) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('Hackathon news unavailable:', error instanceof Error ? error.message : error);
    }
    await cache.set(NEWS_CACHE_KEY, [], 2 * 60);
    return [];
  }
}
