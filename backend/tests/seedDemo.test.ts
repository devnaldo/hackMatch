import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../src/config/db';
import {
  DEMO_EMAIL_DOMAIN,
  DEMO_HACKATHON_SOURCE,
  DEMO_PASSWORD_MIN_LENGTH,
  seedDemoData,
} from '../prisma/seedDemo';
import { removeDemoData } from '../prisma/seedDemoRemove';

const DEMO_PASSWORD = 'demo-test-password-123';
const confirmedEnv = {
  ...process.env,
  DEMO_SEED_CONFIRM: 'yes',
  DEMO_PASSWORD,
};
const silentLogger = { log: () => undefined };

async function demoCounts() {
  const [users, hackathons, teams, members, requests, follows, messages] = await Promise.all([
    prisma.user.count({ where: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } } }),
    prisma.hackathon.count({ where: { source: DEMO_HACKATHON_SOURCE } }),
    prisma.team.count({ where: { leader: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } }),
    prisma.teamMember.count({ where: { user: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } }),
    prisma.teamRequest.count({ where: { sender: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } }),
    prisma.follow.count({ where: { follower: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } }),
    prisma.message.count({ where: { sender: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } }),
  ]);
  return { users, hackathons, teams, members, requests, follows, messages };
}

async function realUserSnapshot() {
  return prisma.user.findUniqueOrThrow({
    where: { email: 'aisha.rahman@hackmatch.dev' },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      college: true,
      branch: true,
      bio: true,
      role: true,
      updatedAt: true,
    },
  });
}

let realUserBefore: Awaited<ReturnType<typeof realUserSnapshot>>;
let adminCountBefore = 0;
let countsAfterFirstSeed: Awaited<ReturnType<typeof demoCounts>>;
const seedLogs: string[] = [];

beforeAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } },
  });
  await prisma.hackathon.deleteMany({ where: { source: DEMO_HACKATHON_SOURCE } });

  realUserBefore = await realUserSnapshot();
  adminCountBefore = await prisma.user.count({ where: { role: 'admin' } });

  await seedDemoData({
    env: confirmedEnv,
    logger: { log: (message?: unknown) => seedLogs.push(String(message)) },
  });
  countsAfterFirstSeed = await demoCounts();
});

afterAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } },
  });
  await prisma.hackathon.deleteMany({ where: { source: DEMO_HACKATHON_SOURCE } });
});

describe('demo seed', () => {
  it('creates the expected demo users, teams, requests, follows, and messages', async () => {
    const users = await prisma.user.findMany({
      where: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } },
      select: {
        name: true,
        email: true,
        role: true,
        avatar: true,
        hasAvatar: true,
        profilePicture: true,
        skills: true,
      },
    });

    expect(users).toHaveLength(12);
    expect(users.every((user) => /^[a-z]+@demo\.hackmatch\.dev$/.test(user.email))).toBe(true);
    expect(users.every((user) => user.role === 'user')).toBe(true);
    expect(users.every((user) => user.avatar === null && user.hasAvatar === false)).toBe(true);
    expect(users.every((user) => user.profilePicture === '')).toBe(true);

    const allSkills = users.flatMap((user) => JSON.parse(user.skills) as string[]);
    expect(allSkills).toContain('Design Systems');
    expect(allSkills).toContain('Data Visualization');

    expect(countsAfterFirstSeed.users).toBe(12);
    expect(countsAfterFirstSeed.teams).toBe(6);
    expect(countsAfterFirstSeed.members).toBe(12);
    expect(countsAfterFirstSeed.requests).toBe(8);
    expect(countsAfterFirstSeed.follows).toBe(15);
    expect(countsAfterFirstSeed.messages).toBe(6);
  });

  it('is idempotent and never creates duplicates on a second run', async () => {
    await seedDemoData({ env: confirmedEnv, logger: silentLogger });
    const countsAfterSecondSeed = await demoCounts();

    expect(countsAfterSecondSeed).toEqual(countsAfterFirstSeed);
  });

  it('never creates an admin or changes the existing admin count', async () => {
    const adminCountAfter = await prisma.user.count({ where: { role: 'admin' } });
    const demoAdmins = await prisma.user.count({
      where: {
        role: 'admin',
        email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' },
      },
    });

    expect(demoAdmins).toBe(0);
    expect(adminCountAfter).toBe(adminCountBefore);
  });

  it('does not change an existing real user', async () => {
    const realUserAfter = await realUserSnapshot();
    expect(realUserAfter).toEqual(realUserBefore);
  });

  it('prints only the database host and safe creation counts', () => {
    const output = seedLogs.join('\n');

    expect(output).toMatch(/database host: [^/\s]+/i);
    expect(output).toContain('Will create:');
    expect(output).not.toContain(DEMO_PASSWORD);
    expect(output).not.toContain('postgresql://');
  });

  it('creates future sample hackathons when fewer than three are upcoming', async () => {
    const futureNow = new Date('2030-01-01T12:00:00.000Z');
    await seedDemoData({ env: confirmedEnv, logger: silentLogger, now: futureNow });
    await seedDemoData({ env: confirmedEnv, logger: silentLogger, now: futureNow });

    const samples = await prisma.hackathon.findMany({
      where: { source: DEMO_HACKATHON_SOURCE },
      select: { date: true, city: true, mode: true, isEditedByAdmin: true },
    });

    expect(samples).toHaveLength(3);
    expect(samples.every((sample) => sample.isEditedByAdmin)).toBe(true);
    expect(samples.every((sample) => sample.date >= '2030-01-01')).toBe(true);
    expect(samples.every((sample) => Boolean(sample.city) && Boolean(sample.mode))).toBe(true);
  });

  it('refuses to seed or remove without the confirmation variable', async () => {
    const countsBefore = await demoCounts();
    const unconfirmedEnv = { ...confirmedEnv, DEMO_SEED_CONFIRM: undefined };

    await expect(
      seedDemoData({ env: unconfirmedEnv, logger: silentLogger })
    ).rejects.toThrow(/DEMO_SEED_CONFIRM=yes/);

    await expect(
      seedDemoData({
        env: { ...confirmedEnv, DEMO_PASSWORD: 'too-short' },
        logger: silentLogger,
      })
    ).rejects.toThrow(new RegExp(`at least ${DEMO_PASSWORD_MIN_LENGTH} characters`));

    await expect(
      removeDemoData({ env: unconfirmedEnv, logger: silentLogger })
    ).rejects.toThrow(/DEMO_SEED_CONFIRM=yes/);

    expect(await demoCounts()).toEqual(countsBefore);
  });

  it('removes only demo-domain users and cascades their demo data', async () => {
    const nonDemoUsersBefore = await prisma.user.count({
      where: { NOT: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } } },
    });
    const demoUsersBefore = await prisma.user.count({
      where: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } },
    });

    const deleted = await removeDemoData({ env: confirmedEnv, logger: silentLogger });

    expect(deleted).toBe(demoUsersBefore);
    expect(
      await prisma.user.count({
        where: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } },
      })
    ).toBe(0);
    expect(
      await prisma.user.count({
        where: { NOT: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } } },
      })
    ).toBe(nonDemoUsersBefore);
    expect(await prisma.team.count({ where: { leader: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } })).toBe(0);
    expect(await prisma.teamMember.count({ where: { user: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } })).toBe(0);
    expect(await prisma.teamRequest.count({ where: { sender: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } })).toBe(0);
    expect(await prisma.follow.count({ where: { follower: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } })).toBe(0);
    expect(await prisma.message.count({ where: { sender: { email: { endsWith: DEMO_EMAIL_DOMAIN } } } })).toBe(0);
    expect(await realUserSnapshot()).toEqual(realUserBefore);
  });
});
