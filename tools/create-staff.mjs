import { randomBytes } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { requiredEnv } from '../lib/env.js';
import { hashPassword } from '../lib/password.mjs';

const username = process.argv[2];
if (process.argv.length !== 3 || !/^[a-zA-Z0-9._-]{3,40}$/.test(username || '')) {
  console.error('Uso: npm run create-staff -- USERNAME (3-40 caratteri: lettere, numeri, . _ -)');
  process.exit(1);
}
const password = randomBytes(24).toString('base64url');
const hash = await hashPassword(password);
const sql = neon(requiredEnv('DATABASE_URL'));
await sql`INSERT INTO staff (username, password_hash) VALUES (${username}, ${hash})`;
console.log(`Account creato per ${username}. La password viene mostrata una sola volta:`);
console.log(password);
