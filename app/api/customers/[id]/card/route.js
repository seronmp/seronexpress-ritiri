import { sql } from '../../../../../lib/db';
import { isAuthed } from '../../../../../lib/auth';
import { renderCard } from '../../../../../tools/render-card.mjs';

export const runtime = 'nodejs';

export async function GET(req, { params }) {
  if (!(await isAuthed())) return Response.json({ error: 'Non autorizzato' }, { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return Response.json({ error: 'ID non valido' }, { status: 400 });
  }
  const rows = await sql`SELECT id, token, customer_name FROM cards WHERE id = ${id}::uuid`;
  if (!rows.length) return Response.json({ error: 'Carta non trovata' }, { status: 404 });
  const card = rows[0];
  const image = await renderCard(card.customer_name || 'Cliente', card.id, card.token);
  return new Response(image, { headers: {
    'Content-Type': 'image/png',
    'Content-Disposition': `attachment; filename="carta-${card.id}.png"`,
    'Cache-Control': 'no-store',
  } });
}
