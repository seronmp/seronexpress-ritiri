import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { validCustomer, validSignature } from '../lib/customer.mjs';
import { privacy, signedDocument, POLICY_URL, POLICY_VERSION } from '../app/ritiro/nuovo/privacy.mjs';
import { hashPassword, verifyPassword } from '../lib/password.mjs';
import { readFile } from 'node:fs/promises';

const logo = 'data:image/png;base64,' + (await readFile('public/seron-logo.png')).toString('base64');

test('customer creation requires valid contact data and consent', () => {
  const data = { id: '12345678-1234-4234-8234-123456789abc', full_name: 'Maria', address: 'Via 1', phone: '123', consent_accepted: true, language: 'it', signature_method: 'typed_name', signature_data: 'Maria' };
  assert.equal(validCustomer(data), true);
  assert.equal(validCustomer({ ...data, consent_accepted: false }), false);
  assert.equal(validCustomer({ ...data, address: '  ' }), false);
  assert.equal(validCustomer({ ...data, phone: 'x'.repeat(41) }), false);
  assert.equal(validCustomer({ ...data, id: 'wrong' }), false);
  assert.equal(validCustomer({ ...data, language: 'en' }), false);
  assert.equal(validCustomer({ ...data, signature_method: 'other' }), false);
});

test('downloaded signed record includes the chosen notice and escapes user input', () => {
  const html = signedDocument({ id: '123', name: '<img src=x>', address: 'Via 1', phone: '123',
    language: 'de', signatureType: 'typed_name', signature: '<script>', signedAt: '2026-01-01T00:00:00Z' }, logo);
  assert.ok(html.includes(privacy.de.notice));
  assert.match(html, /&lt;img src=x&gt;/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /privacy\.html/);
  assert.doesNotMatch(html, /<script>/);
});

test('printable record retains a drawn signature and the chosen language', () => {
  const signature = 'data:image/png;base64,aGVsbG8=';
  const html = signedDocument({ id: '123', name: 'Maria', address: 'Via 1', phone: '123',
    language: 'it', signatureType: 'canvas_drawn', signature, signedAt: '2026-01-01T00:00:00Z' }, logo);
  assert.ok(html.includes(privacy.it.notice.replaceAll("'", '&#39;')));
  assert.ok(html.includes(`src="${signature}"`));
  assert.ok(html.includes(POLICY_URL));
  assert.match(html, new RegExp(`v${POLICY_VERSION.replace('.', '\\.')}`));
  assert.ok(html.includes(`src="${logo}"`));
  assert.match(html, /@page\{size:A4;margin:15mm\}/);
  assert.match(html, /<footer>Seron GmbH · Glurnserstr\. 20 · 39024 Mals \(BZ\)<br>PI e CF \/ MwSt\.-Nr\. und Steuernr\.: IT03215630215<\/footer>/);
});

test('signatures must contain a nonblank typed name or nonblank valid canvas PNG', async () => {
  const blank = await sharp({ create: { width: 600, height: 180, channels: 4, background: '#00000000' } }).png().toBuffer();
  const drawn = await sharp(blank).composite([{ input: Buffer.from('<svg width="600" height="180"><path d="M5 5 L50 40" stroke="black" stroke-width="3"/></svg>') }]).png().toBuffer();
  const data = image => 'data:image/png;base64,' + image.toString('base64');
  assert.equal(await validSignature('typed_name', '  '), false);
  assert.equal(await validSignature('typed_name', 'Maria'), true);
  assert.equal(await validSignature('canvas_drawn', data(blank)), false);
  assert.equal(await validSignature('canvas_drawn', data(drawn)), true);
  assert.equal(await validSignature('canvas_drawn', 'data:image/png;base64,YQ=='), false);
});

test('individual staff passwords are salted and verified', async () => {
  const a = await hashPassword('test-password');
  const b = await hashPassword('test-password');
  assert.notEqual(a, b);
  assert.equal(await verifyPassword('test-password', a), true);
  assert.equal(await verifyPassword('incorrect', a), false);
});
