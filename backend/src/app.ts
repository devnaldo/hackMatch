import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';
import { parseCorsOrigins } from './config/cors';
import { swaggerSpec } from './config/swagger';
import { apiRateLimiter } from './middleware/rateLimiter';
import { errorHandler, notFound } from './middleware/error';

import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import teamRoutes from './routes/teamRoutes';
import hackathonRoutes from './routes/hackathonRoutes';
import matchRoutes from './routes/matchRoutes';
import requestRoutes from './routes/requestRoutes';
import messageRoutes from './routes/messageRoutes';
import notificationRoutes from './routes/notificationRoutes';
import ideaRoutes from './routes/ideaRoutes';
import adminRoutes from './routes/adminRoutes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(compression());
  app.use(cors({ origin: parseCorsOrigins(process.env.CLIENT_URL) }));
  app.use(express.json({ limit: '200kb' }));
  app.use(express.urlencoded({ extended: true, limit: '200kb' }));

  // Lightweight health check (no database access, safe for cold-start probing)
  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'UP',
      timestamp: new Date().toISOString(),
      service: 'HackMatch API',
    });
  });

  const swaggerEnabled = process.env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER === 'true';
  if (swaggerEnabled) {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  }

  app.use('/api', apiRateLimiter);

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/teams', teamRoutes);
  app.use('/api/hackathons', hackathonRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/ideas', ideaRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
