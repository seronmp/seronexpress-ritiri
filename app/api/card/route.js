import { sql } from '../../../lib/db';
import { isAuthed } from '../../../lib/auth';

const TOKEN_RE = /^[A-Za-z0-9_-]{6,40}$/;

export async function GET(req) {
  if (!(await isAuthed())) return Response.json({ error: 'Non autorizzato' }, { status: 401 });
  const t = new URL(req.url).searchParams.get('t') || '';
  if (!TOKEN_RE.test(t)) return Response.json({ error: 'Codice non valido' }, { status: 400 });
  const rows = await sql`SELECT c.id, c.token, c.customer_name, c.email, c.balance,
    (SELECT p.id::text FROM pickups p WHERE p.card_id = c.id AND p.cancelled_at IS NULL ORDER BY p.id DESC LIMIT 1) AS latest_pickup_id
    FROM cards c WHERE upper(c.token) = upper(${t})`;
  if (!rows.length) return Response.json({ error: 'Nessuna carta trovata' }, { status: 404 });
  const history = await sql`SELECT id::text, amount, note, created_at, cancelled_at FROM pickups WHERE card_id = ${rows[0].id} ORDER BY id DESC LIMIT 5`;
  return Response.json({ card: rows[0], history });
}
