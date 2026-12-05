import { sql } from '../../../lib/db';
import { isAuthed } from '../../../lib/auth';

const TOKEN_RE = /^[A-Za-z0-9_-]{6,40}$/;

export async function POST(req) {
  if (!(await isAuthed())) return Response.json({ error: 'Non autorizzato' }, { status: 401 });
  const { token, amount, note } = await req.json().catch(() => ({}));
  const n = Number(amount);
  if (!TOKEN_RE.test(token || '') || ![1, 2, 3].includes(n)) {
    return Response.json({ error: 'Ungültige Daten' }, { status: 400 });
  }
  const text = String(note || '').trim().slice(0, 120) || null;
  // Una sola istruzione = atomica: il saldo non può scendere sotto zero.
  const rows = await sql`
    WITH c AS (
      UPDATE cards SET balance = balance - ${n}::int
      WHERE upper(token) = upper(${token}) AND balance >= ${n}::int
      RETURNING id, token, customer_name, email, balance
    ), p AS (
      INSERT INTO pickups (card_id, amount, note)
      SELECT id, ${n}::int, ${text}::text FROM c
    )
    SELECT * FROM c`;
  if (!rows.length) return Response.json({ error: 'Guthaben unzureichend oder Karte unbekannt' }, { status: 409 });
  return Response.json({ card: rows[0] });
}
