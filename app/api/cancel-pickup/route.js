import { sql } from '../../../lib/db';
import { isAuthed } from '../../../lib/auth';

export async function POST(req) {
  if (!(await isAuthed())) return Response.json({ error: 'Non autorizzato' }, { status: 401 });
  const { token, pickupId } = await req.json().catch(() => ({}));
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{6,40}$/.test(token) ||
      typeof pickupId !== 'string' || !/^[1-9][0-9]*$/.test(pickupId)) {
    return Response.json({ error: 'Ungültige Daten' }, { status: 400 });
  }
  const rows = await sql`SELECT * FROM public.cancel_latest_pickup(${token}, ${pickupId})`;
  if (!rows.length) {
    return Response.json({ error: 'Diese Abholung ist nicht mehr die letzte aktive Abholung. Aktualisieren Sie die Karte und versuchen Sie es erneut.' }, { status: 409 });
  }
  return Response.json({ card: rows[0] });
}
