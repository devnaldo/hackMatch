import { describe, it, expect } from 'vitest';
import { prisma } from '../src/config/db';
import { seedDatabase } from '../src/seed';

async function counts() {
  const [users, hackathons, teams, requests] = await Promise.all([
    prisma.user.count(),
    prisma.hackathon.count(),
    prisma.team.count(),
    prisma.teamRequest.count(),
  ]);
  return { users, hackathons, teams, requests };
}

describe('seed script', () => {
  it('is idempotent and never duplicates seeded rows', async () => {
    const before = await counts();

    await seedDatabase();
    await seedDatabase();

    const after = await counts();

    expect(after.users).toBe(before.users);
    expect(after.hackathons).toBe(before.hackathons);
    expect(after.teams).toBe(before.teams);
    expect(after.requests).toBe(before.requests);
  });
});
