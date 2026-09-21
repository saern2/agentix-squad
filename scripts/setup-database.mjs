import fs from 'node:fs';
import { ensureSchemaFromEnv } from '../lib/schema.mjs';
if (fs.existsSync('.env')) process.loadEnvFile('.env');
await ensureSchemaFromEnv();
console.log('Database tables ready. Existing records preserved.');
