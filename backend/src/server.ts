import 'dotenv/config';
import { createApp } from './app';
import { connectDB } from './config/db';
import { seedDatabase } from './seed';

const PORT = process.env.PORT || 5000;

function assertProductionSecrets() {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production.');
  }
}

async function start() {
  assertProductionSecrets();

  const app = createApp();

  app.listen(PORT, async () => {
    console.log(`HackMatch API listening on port ${PORT}`);

    await connectDB();

    if (process.env.AUTO_SEED === 'true') {
      await seedDatabase();
    }
  });
}

start().catch((error) => {
  console.error('Failed to start HackMatch API:', error);
  process.exit(1);
});
