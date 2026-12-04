import { describe, it, expect } from 'vitest';
import { prisma } from '../src/config/db';
import { seedDatabase } from '../src/seed';

async function counts() {
  const [users, hackathons, teams, requests, members, registrations] = await Promise.all([
    prisma.user.count(),
    prisma.hackathon.count(),
    prisma.team.count(),
    prisma.teamRequest.count(),
    prisma.teamMember.count(),
    prisma.hackathonParticipant.count(),
  ]);
  return { users, hackathons, teams, requests, members, registrations };
}

const NEURAL_TEAM_ID = '33333333-3333-4333-8333-333333333331';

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
    expect(after.members).toBe(before.members);
    expect(after.registrations).toBe(before.registrations);
    expect(after.users).toBeGreaterThanOrEqual(12);
    expect(after.hackathons).toBeGreaterThanOrEqual(12);
    expect(after.teams).toBeGreaterThanOrEqual(12);
    expect(after.requests).toBeGreaterThanOrEqual(12);
    expect(after.members).toBeGreaterThanOrEqual(24);
  });

  it('never overwrites edits made to seeded records', async () => {
    const original = await prisma.team.findUniqueOrThrow({ where: { id: NEURAL_TEAM_ID } });
    const changedName = `${original.teamName} (edited after seed)`;

    await prisma.team.update({ where: { id: NEURAL_TEAM_ID }, data: { teamName: changedName } });
    try {
      await seedDatabase();
      const stored = await prisma.team.findUniqueOrThrow({ where: { id: NEURAL_TEAM_ID } });
      expect(stored.teamName).toBe(changedName);
    } finally {
      await prisma.team.update({
        where: { id: NEURAL_TEAM_ID },
        data: { teamName: original.teamName },
      });
    }
  });
});
