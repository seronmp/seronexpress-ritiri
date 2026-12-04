import { setSession, clearSession, currentStaff } from '../../../lib/auth';
import { sql } from '../../../lib/db';
import { verifyPassword } from '../../../lib/password.mjs';

export async function GET() {
  const staff = await currentStaff();
  return staff ? Response.json({ authed: true, username: staff.username }) : Response.json({ authed: false }, { status: 401 });
}
export async function POST(req) {
  const body = await req.json().catch(() => null);
  const username = body?.username, password = body?.password;
  if (typeof username !== 'string' || !/^[a-zA-Z0-9._-]{3,40}$/.test(username) ||
      typeof password !== 'string' || !password || password.length > 200) {
    return Response.json({ error: 'Credenziali non valide' }, { status: 401 });
  }
  const rows = await sql`SELECT id, password_hash FROM staff WHERE username = ${username} AND active = true`;
  if (!rows.length || !(await verifyPassword(password, rows[0].password_hash))) {
    return Response.json({ error: 'Credenziali non valide' }, { status: 401 });
  }
  await setSession(rows[0].id);
  return Response.json({ ok: true });
}
export async function DELETE() { await clearSession(); return Response.json({ ok: true }); }
