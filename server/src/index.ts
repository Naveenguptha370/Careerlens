import { env } from './config/env.js';
import { initDatabase, prisma } from './config/prisma.js';
import { logger } from './config/logger.js';
import { app } from './app.js';

async function start() {
  await initDatabase();

  const server = app.listen(env.PORT, () => {
    logger.info(`CareerLens API listening on http://localhost:${env.PORT}`, {
      env: env.NODE_ENV,
      aiMode: env.hasOpenAI ? 'openai-live' : 'deterministic-demo',
      docs: `http://localhost:${env.PORT}/api/docs`,
    });
  });

  const shutdown = async () => {
    logger.info('Shutting down CareerLens API gracefully...');
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  logger.error('Failed to start server', { error: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
