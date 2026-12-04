import { randomBytes } from 'node:crypto';
import sharp from 'sharp';

export function validCustomer(body) {
  return body && typeof body === 'object' &&
    typeof body.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id) &&
    typeof body.full_name === 'string' && body.full_name.trim().length > 0 && body.full_name.trim().length <= 100 &&
    typeof body.address === 'string' && body.address.trim().length > 0 && body.address.trim().length <= 200 &&
    typeof body.phone === 'string' && body.phone.trim().length > 0 && body.phone.trim().length <= 40 &&
    body.consent_accepted === true && ['it', 'de'].includes(body.language) &&
    ['canvas_drawn', 'typed_name'].includes(body.signature_method) && typeof body.signature_data === 'string';
}

export async function validSignature(method, value) {
  if (method === 'typed_name') return value.trim().length > 0 && value.trim().length <= 100;
  if (method !== 'canvas_drawn' || value.length > 250000 ||
      !/^data:image\/png;base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) return false;
  try {
    const data = Buffer.from(value.slice('data:image/png;base64,'.length), 'base64');
    const image = sharp(data, { limitInputPixels: 600 * 180 });
    const metadata = await image.metadata();
    if (metadata.format !== 'png' || metadata.width !== 600 || metadata.height !== 180 || !metadata.hasAlpha) return false;
    const pixels = await image.toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 3; i < pixels.data.length; i += pixels.info.channels) {
      if (pixels.data[i] !== 0) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function newToken() {
  return randomBytes(18).toString('base64url');
}
