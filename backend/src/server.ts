import 'dotenv/config';
import http from 'http';
import { createApp } from './app';
import { connectDB } from './config/db';
import { SocketService } from './services/socketService';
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
  const server = http.createServer(app);
  SocketService.init(server);

  server.listen(PORT, async () => {
    console.log(`HackMatch API listening on port ${PORT}`);

    await connectDB();

    if (process.env.AUTO_SEED !== 'false') {
      await seedDatabase();
    }
  });
}

start().catch((error) => {
  console.error('Failed to start HackMatch API:', error);
  process.exit(1);
});
