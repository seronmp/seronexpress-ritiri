import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { renderCard } from './render-card.mjs';
import { scanToken } from '../lib/scan-token.mjs';

test('generated image contains the customer QR in the original slot', async () => {
  const token = 'abc123_example';
  const image = await renderCard('Cliente & esempio', '12345678-1234-1234-1234-123456789abc', token);
  const { data, info } = await sharp(image)
    .extract({ left: 303, top: 347, width: 222, height: 222 })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const decoded = jsQR(new Uint8ClampedArray(data), info.width, info.height);
  assert.equal(decoded?.data, token);
  const full = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(jsQR(new Uint8ClampedArray(full.data), full.info.width, full.info.height)?.data, token);
});

test('card text remains distinguishable without system fonts', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'card-font-test-'));
  try {
    const config = path.join(dir, 'fonts.conf');
    await writeFile(config, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
      <fontconfig><dir>${dir}/empty</dir><cachedir>${dir}</cachedir></fontconfig>`);
    const script = `
      import { createHash } from 'node:crypto';
      import sharp from 'sharp';
      import { renderCard } from './tools/render-card.mjs';
      async function fingerprint(name, id) {
        const image = await renderCard(name, id, 'abc123_example');
        const hash = async region => createHash('sha256').update(await sharp(image).extract(region).raw().toBuffer()).digest('hex');
        return [
          await hash({ left: 232, top: 620, width: 510, height: 32 }),
          await hash({ left: 320, top: 690, width: 430, height: 25 }),
        ];
      }
      const a = await fingerprint('Mario Rossi', '11111111-1111-4111-8111-111111111111');
      const b = await fingerprint('Paolo Rossi', '22222222-2222-4222-8222-222222222222');
      console.log(JSON.stringify([a, b]));
    `;
    const { stdout } = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', script], {
      cwd: process.cwd(), env: { ...process.env, FONTCONFIG_FILE: config },
    });
    const [first, second] = JSON.parse(stdout);
    assert.notEqual(first[0], second[0], 'different names should not render as identical missing glyphs');
    assert.notEqual(first[1], second[1], 'different IDs should not render as identical missing glyphs');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('scanner accepts card links or tokens and rejects invalid input', () => {
  assert.equal(scanToken('https://seron-app.com/seronexpress/card?t=abc123_example'), 'abc123_example');
  assert.equal(scanToken('HTTPS://SERON-APP.COM/SERONEXPRESS/CARD?T=abc123_example'), 'abc123_example');
  assert.equal(scanToken(' abc123 '), 'abc123');
  assert.equal(scanToken('https://example.com/?t=bad!'), null);
  assert.equal(scanToken('not a code'), null);
});
