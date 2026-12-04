import { test } from 'node:test';
import assert from 'node:assert/strict';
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

test('scanner accepts card links or tokens and rejects invalid input', () => {
  assert.equal(scanToken('https://seron-app.com/seronexpress/card?t=abc123_example'), 'abc123_example');
  assert.equal(scanToken('HTTPS://SERON-APP.COM/SERONEXPRESS/CARD?T=abc123_example'), 'abc123_example');
  assert.equal(scanToken(' abc123 '), 'abc123');
  assert.equal(scanToken('https://example.com/?t=bad!'), null);
  assert.equal(scanToken('not a code'), null);
});
