import dotenv from 'dotenv';

dotenv.config({ path: 'db/.env.local' });

export function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
