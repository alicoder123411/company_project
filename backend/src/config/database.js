import pg from 'pg';
import env from './env.js';
import logger from '../utils/logger.js';

const { Pool } = pg;

let pool = null;

if (env.databaseUrl) {
  const isLocalDb =
    env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1');

  pool = new Pool({
    connectionString: env.databaseUrl,
    ssl: isLocalDb ? false : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  pool.on('error', (err) => {
    logger.error('Unexpected PostgreSQL pool error', { message: err.message });
  });
}

export const isDatabaseConfigured = () => Boolean(pool);

export const query = async (text, params = []) => {
  if (!pool) {
    const error = new Error('PostgreSQL database is not configured. Set DATABASE_URL in backend/.env.');
    error.statusCode = 503;
    error.code = 'DB_NOT_CONFIGURED';
    throw error;
  }
  return pool.query(text, params);
};

export const checkDatabaseHealth = async () => {
  if (!pool) {
    return {
      configured: false,
      connected: false,
      message: 'DATABASE_URL is not configured',
    };
  }

  try {
    await pool.query('SELECT 1 AS ok');
    return {
      configured: true,
      connected: true,
      message: 'PostgreSQL connection healthy',
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      message: err.message,
    };
  }
};

export const closeDatabase = async () => {
  if (pool) {
    await pool.end();
  }
};

export default {
  query,
  isDatabaseConfigured,
  checkDatabaseHealth,
  closeDatabase,
};
