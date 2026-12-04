import 'dotenv/config';
import { createServer } from 'http';
import cron from 'node-cron';
import { createApp } from './app';
import { connectDB } from './config/db';
import { seedDatabase } from './seed';
import { initSocket } from './socket';
import { maybeSyncOnStartup, syncHackathons } from './services/hackathonSyncService';

const PORT = process.env.PORT || 5000;

function assertProductionSecrets() {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production.');
  }
}

async function start() {
  assertProductionSecrets();

  const app = createApp();
  const server = createServer(app);
  initSocket(server);

  await connectDB();

  if (process.env.AUTO_SEED === 'true') {
    await seedDatabase();
  }

  server.listen(PORT, async () => {
    console.log(`HackMatch API listening on port ${PORT}`);

    if (process.env.NODE_ENV === 'test') {
      return;
    }

    try {
      await maybeSyncOnStartup();
    } catch (error) {
      console.error('Startup hackathon sync failed:', error);
    }
  });

  if (process.env.NODE_ENV !== 'test') {
    cron.schedule('0 */6 * * *', async () => {
      try {
        await syncHackathons();
      } catch (error) {
        console.error('Scheduled hackathon sync failed:', error);
      }
    });
  }
}

start().catch((error) => {
  console.error('Failed to start HackMatch API:', error);
  process.exit(1);
});
