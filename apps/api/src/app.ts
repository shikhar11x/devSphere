import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import mongoose from 'mongoose';
import { env } from './config/env';
import { logger } from './lib/logger';
import { csrfHeaderCheck } from './middleware/csrf';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimit';
import { authRouter } from './modules/auth/auth.routes';
import { followsRouter } from './modules/follows/follows.routes';
import { onboardingRouter, profilesRouter } from './modules/profiles/profiles.routes';
import { commentsRouter } from './modules/comments/comments.routes';
import { communitiesRouter } from './modules/communities/communities.routes';
import { notificationsRouter } from './modules/notifications/notifications.routes';
import { feedRouter, meRouter, postsRouter, userPostsRouter } from './modules/posts/posts.routes';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // correct client IPs behind Render/Fly/Vercel proxies

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(
    pinoHttp({
      logger,
      serializers: {
        req: (req) => ({ method: req.method, url: req.url }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(mongoSanitize()); // strips $ and . keys (NoSQL injection)

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.get('/health/ready', (_req, res) =>
    mongoose.connection.readyState === 1
      ? res.json({ ok: true })
      : res.status(503).json({ ok: false }),
  );

  app.get('/', (_req, res) => res.json({ name: 'DevSphere API', status: 'ok' }));

  app.use('/api', apiLimiter, csrfHeaderCheck);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/profiles', profilesRouter);
  app.use('/api/v1/onboarding', onboardingRouter);
  app.use('/api/v1/users', followsRouter);
  app.use('/api/v1/feed', feedRouter);
  app.use('/api/v1/posts', postsRouter);
  app.use('/api/v1/comments', commentsRouter);
  app.use('/api/v1/me', meRouter);
  app.use('/api/v1/communities', communitiesRouter);
  app.use('/api/v1/notifications', notificationsRouter);
  app.use('/api/v1/users', userPostsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}