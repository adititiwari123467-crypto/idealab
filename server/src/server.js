import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { ensureSeedData } from './utils/seedData.js';
import { logger } from './utils/logger.js';

async function startServer() {
  try {
    await connectDatabase();

    // Seed baseline reference data (departments, courses, verified Indian colleges/cutoffs, demo accounts) if DB is empty
    if (env.useMemoryDb || process.env.AUTO_SEED !== 'false') {
      await ensureSeedData();
    }

    const server = app.listen(env.port, () => {
      logger.info(`Career Intelligence API listening on http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      logger.info('Shutting down server gracefully...');
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    logger.error('Failed to start server', { message: err.message });
    process.exit(1);
  }
}

startServer();
