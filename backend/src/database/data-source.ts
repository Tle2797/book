import 'dotenv/config';
import { DataSource } from 'typeorm';
import { createDatabaseOptions } from './database.config';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

const useSsl = process.env.DB_SSL === 'true';

export default new DataSource(createDatabaseOptions(databaseUrl, useSsl));
