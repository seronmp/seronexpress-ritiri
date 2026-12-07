import QRCode from 'qrcode';
import sharp from 'sharp';
import path from 'node:path';

export async function renderCard(name, id, qrContent) {
  const escapeXml = value => value.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[c]);
  const fontfile = path.resolve('ritiro/DejaVuSans.ttf');
  const renderText = (value, size, width, height) => sharp({
    text: { text: `<span foreground="#222222">${escapeXml(value)}</span>`, font: `DejaVu Sans ${size}`, fontfile, rgba: true },
  }).resize({ width, height, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
  const [nameText, idText] = await Promise.all([
    renderText(name, 25, 510, 26),
    renderText(id, 19, 430, 20),
  ]);
  const qr = await QRCode.toBuffer(qrContent, { type: 'png', width: 222, margin: 4, errorCorrectionLevel: 'M' });
  return sharp('ritiro/Website Punktekarte.png')
    .composite([{ input: qr, left: 303, top: 347 }, { input: nameText, left: 232, top: 625 }, { input: idText, left: 320, top: 694 }])
    .png()
    .toBuffer();
}
