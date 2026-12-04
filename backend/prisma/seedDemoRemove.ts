import 'dotenv/config';
import type { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../src/config/db';
import {
  DEMO_EMAIL_DOMAIN,
  DemoSeedRefusalError,
  assertDemoSeedConfirmed,
  getDemoDatabaseHost,
} from './seedDemo';

type DemoEnv = Record<string, string | undefined>;
type DemoLogger = Pick<Console, 'log'>;

interface DemoRemoveOptions {
  env?: DemoEnv;
  client?: PrismaClient;
  logger?: DemoLogger;
}

export async function removeDemoData(options: DemoRemoveOptions = {}): Promise<number> {
  const env = options.env ?? process.env;
  const client = options.client ?? defaultPrisma;
  const logger = options.logger ?? console;

  assertDemoSeedConfirmed(env);
  const host = getDemoDatabaseHost(env);

  const demoUsers = await client.user.findMany({
    where: { email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' } },
    select: { id: true, email: true },
  });

  if (demoUsers.some((user) => !user.email.toLowerCase().endsWith(DEMO_EMAIL_DOMAIN))) {
    throw new DemoSeedRefusalError(
      `Refusing to delete: a matched account is outside the ${DEMO_EMAIL_DOMAIN} domain.`
    );
  }

  logger.log(`Demo cleanup database host: ${host}`);
  logger.log(
    `Will delete ${demoUsers.length} users with email addresses ending in ${DEMO_EMAIL_DOMAIN}.`
  );

  if (!demoUsers.length) {
    logger.log('No demo users to delete.');
    return 0;
  }

  const result = await client.user.deleteMany({
    where: {
      id: { in: demoUsers.map((user) => user.id) },
      email: { endsWith: DEMO_EMAIL_DOMAIN, mode: 'insensitive' },
    },
  });

  logger.log(`Deleted ${result.count} demo users.`);
  return result.count;
}

if (require.main === module) {
  removeDemoData()
    .then(async () => {
      await defaultPrisma.$disconnect();
    })
    .catch(async (error) => {
      console.error(error instanceof Error ? error.message : 'Demo cleanup failed.');
      await defaultPrisma.$disconnect();
      process.exitCode = 1;
    });
}
