import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { requiredEnv } from '../lib/env.js';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { hashPassword } from '../lib/password.mjs';
import { POLICY_URL, POLICY_VERSION } from '../app/ritiro/nuovo/privacy.mjs';

test('staff creates a customer idempotently and downloads its card', {
  skip: process.env.CUSTOMER_INTEGRATION_TEST !== '1',
}, async () => {
  const base = process.env.TEST_APP_URL || 'http://127.0.0.1:3000/seronexpress';
  const sql = neon(requiredEnv('DATABASE_URL'));
  const staffId = randomUUID();
  const username = 'test_' + randomUUID().replaceAll('-', '');
  const password = randomUUID();
  const data = { id: randomUUID(), full_name: 'Test Customer', address: 'Test address', phone: '123456', consent_accepted: true, language: 'it', signature_method: 'typed_name', signature_data: 'Test Customer' };
  const drawnId = randomUUID();
  const headers = { 'Content-Type': 'application/json' };
  try {
    const unauth = await fetch(base + '/api/customers', { method: 'POST', headers, body: JSON.stringify(data) });
    assert.equal(unauth.status, 401);
    await sql`INSERT INTO staff (id, username, password_hash) VALUES (${staffId}::uuid, ${username}, ${await hashPassword(password)})`;
    const login = await fetch(base + '/api/login', { method: 'POST', headers, body: JSON.stringify({ username, password }) });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie);
    const authHeaders = { ...headers, cookie };
    const post = body => fetch(base + '/api/customers', { method: 'POST', headers: authHeaders, body: JSON.stringify(body) });
    assert.equal((await post({ ...data, consent_accepted: false })).status, 400);
    assert.equal((await post({ ...data, signature_data: '' })).status, 400);
    assert.equal((await post(data)).status, 200);
    assert.equal((await post(data)).status, 200);
    assert.equal((await post({ ...data, full_name: 'Different' })).status, 409);
    assert.equal((await post({ ...data, signature_data: 'Different' })).status, 409);
    const rows = await sql`SELECT customer_name, customer_address, customer_phone, balance, token, consent_accepted,
      privacy_policy_url, privacy_policy_version, consent_language, signature_method, signature_data, consented_at, created_by_staff_id
      FROM cards WHERE id = ${data.id}::uuid`;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].customer_name, data.full_name);
    assert.equal(rows[0].customer_address, data.address);
    assert.equal(rows[0].customer_phone, data.phone);
    assert.equal(rows[0].balance, 20);
    assert.equal(rows[0].consent_accepted, true);
    assert.equal(rows[0].privacy_policy_url, POLICY_URL);
    assert.equal(rows[0].privacy_policy_version, POLICY_VERSION);
    assert.equal(rows[0].consent_language, data.language);
    assert.equal(rows[0].signature_method, data.signature_method);
    assert.equal(rows[0].signature_data, data.signature_data);
    assert.equal(rows[0].created_by_staff_id, staffId);
    assert.ok(!Number.isNaN(Date.parse(rows[0].consented_at)));
    const image = await fetch(`${base}/api/customers/${data.id}/card`, { headers: { cookie } });
    assert.equal(image.status, 200);
    assert.match(image.headers.get('content-type'), /image\/png/);
    const raw = await sharp(Buffer.from(await image.arrayBuffer()))
      .extract({ left: 303, top: 347, width: 222, height: 222 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const qr = jsQR(new Uint8ClampedArray(raw.data), raw.info.width, raw.info.height);
    assert.equal(qr.data, rows[0].token);
    const blank = await sharp({ create: { width: 600, height: 180, channels: 4, background: '#00000000' } }).png().toBuffer();
    const drawn = await sharp(blank).composite([{ input: Buffer.from('<svg width="600" height="180"><path d="M5 5 L50 40" stroke="black" stroke-width="3"/></svg>') }]).png().toBuffer();
    const canvasData = { ...data, id: drawnId, language: 'de', signature_method: 'canvas_drawn', signature_data: 'data:image/png;base64,' + drawn.toString('base64') };
    assert.equal((await post({ ...canvasData, signature_data: 'data:image/png;base64,' + blank.toString('base64') })).status, 400);
    assert.equal((await post(canvasData)).status, 200);
    const saved = await sql`SELECT signature_method, signature_data, consent_language, created_by_staff_id FROM cards WHERE id = ${drawnId}::uuid`;
    assert.equal(saved[0].signature_method, 'canvas_drawn');
    assert.equal(saved[0].signature_data, canvasData.signature_data);
    assert.equal(saved[0].consent_language, 'de');
    assert.equal(saved[0].created_by_staff_id, staffId);
    await sql`UPDATE staff SET active = false WHERE id = ${staffId}::uuid`;
    assert.equal((await post({ ...data, id: randomUUID() })).status, 401);
  } finally {
    await sql`DELETE FROM cards WHERE id = ${data.id}::uuid AND created_by_staff_id = ${staffId}::uuid`;
    await sql`DELETE FROM cards WHERE id = ${drawnId}::uuid AND created_by_staff_id = ${staffId}::uuid`;
    await sql`DELETE FROM staff WHERE id = ${staffId}::uuid AND username = ${username}`;
  }
});
