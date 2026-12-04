import crypto from 'crypto';
import { cookies } from 'next/headers';
import { requiredEnv } from './env.js';
import { sql } from './db.js';

const NAME = 'sx';
const MAX_AGE = 60 * 60 * 12; // 12 ore
const mac = v => crypto.createHmac('sha256', requiredEnv('SESSION_SECRET')).update(v).digest('base64url');

export async function setSession(staffId) {
  const payload = Buffer.from(JSON.stringify({ id: staffId, exp: Date.now() + MAX_AGE * 1000 })).toString('base64url');
  const jar = await cookies();
  jar.set(NAME, `${payload}.${mac(payload)}`, {
    httpOnly: true, sameSite: 'strict', path: '/', maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === 'production',
  });
}

export async function clearSession() { (await cookies()).delete(NAME); }

export async function currentStaff() {
  const v = (await cookies()).get(NAME)?.value || '';
  const parts = v.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const good = mac(payload);
  if (!/^[A-Za-z0-9_-]+$/.test(sig) || sig.length !== good.length ||
      !crypto.timingSafeEqual(Buffer.from(sig, 'ascii'), Buffer.from(good, 'ascii'))) return null;
  let session;
  try { session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { return null; }
  if (typeof session?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(session.id) ||
      !Number.isSafeInteger(session.exp) || session.exp <= Date.now()) return null;
  const rows = await sql`SELECT id, username FROM staff WHERE id::text = ${session.id} AND active = true`;
  return rows[0] || null;
}

export async function isAuthed() { return !!(await currentStaff()); }
