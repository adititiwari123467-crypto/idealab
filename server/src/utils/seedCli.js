import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ensureSeedData } from './seedData.js';
import { logger } from './logger.js';

async function runSeed() {
  try {
    await connectDatabase();
    const result = await ensureSeedData({ force: true });
    logger.info('Seed CLI complete', result);
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    logger.error('Seed CLI failed', { message: err.message });
    process.exit(1);
  }
}

runSeed();
