import mongoose from 'mongoose';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';

async function main() {
  await mongoose.connect(env.MONGODB_URI);
  logger.info('MongoDB connected');

  const server = createApp().listen(env.PORT, () =>
    logger.info(`API listening on http://localhost:${env.PORT}`),
  );

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      logger.error(`Port ${env.PORT} is already in use. Stop the other process or change PORT in .env`);
    } else {
      logger.error(err);
    }
    process.exit(1);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  logger.error(err, 'Failed to start');
  process.exit(1);
});