import app from './src/app.js';
import env from './src/config/env.js';
import logger from './src/utils/logger.js';
import { closeDatabase } from './src/config/database.js';

const server = app.listen(env.port, () => {
  logger.info(`Backend server listening on port ${env.port}`, {
    env: env.nodeEnv,
    aiServiceUrl: env.aiServiceUrl,
  });
});

const shutdown = async (signal) => {
  logger.info(`Received ${signal}, shutting down gracefully`);
  server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export default server;
