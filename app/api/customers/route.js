import { sql } from '../../../lib/db';
import { currentStaff } from '../../../lib/auth';
import { newToken, validCustomer, validSignature } from '../../../lib/customer.mjs';
import { POLICY_URL, POLICY_VERSION } from '../../ritiro/nuovo/privacy.mjs';

export async function POST(req) {
  const staff = await currentStaff();
  if (!staff) return Response.json({ error: 'Non autorizzato' }, { status: 401 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'Dati non validi' }, { status: 400 }); }
  if (!validCustomer(body) || !(await validSignature(body.signature_method, body.signature_data))) {
    return Response.json({ error: 'Compila tutti i campi e fornisci consenso e firma validi.' }, { status: 400 });
  }
  const name = body.full_name.trim(), address = body.address.trim(), phone = body.phone.trim();
  const signature = body.signature_method === 'typed_name' ? body.signature_data.trim() : body.signature_data;
  await sql`INSERT INTO cards (id, token, customer_name, customer_address, customer_phone, balance,
    consent_accepted, privacy_policy_url, privacy_policy_version, consent_language, signature_method, signature_data, consented_at, created_by_staff_id)
    VALUES (${body.id}::uuid, ${newToken()}, ${name}, ${address}, ${phone}, 20, true, ${POLICY_URL}, ${POLICY_VERSION},
      ${body.language}, ${body.signature_method}, ${signature}, now(), ${staff.id}::uuid)
    ON CONFLICT (id) DO NOTHING`;
  const rows = await sql`SELECT id, consented_at FROM cards WHERE id = ${body.id}::uuid AND customer_name = ${name}
    AND customer_address = ${address} AND customer_phone = ${phone} AND consent_accepted = true
    AND privacy_policy_url = ${POLICY_URL} AND privacy_policy_version = ${POLICY_VERSION}
    AND consent_language = ${body.language} AND signature_method = ${body.signature_method}
    AND signature_data = ${signature} AND created_by_staff_id = ${staff.id}::uuid`;
  if (!rows.length) return Response.json({ error: 'Questa richiesta è già associata a dati diversi.' }, { status: 409 });
  return Response.json({ id: rows[0].id, consented_at: rows[0].consented_at }, { headers: { 'Cache-Control': 'no-store' } });
}
