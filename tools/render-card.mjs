import QRCode from 'qrcode';
import sharp from 'sharp';

export async function renderCard(name, id, qrContent) {
  const escapeXml = value => value.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[c]);
  const nameSize = Math.min(25, Math.floor(850 / [...name].length));
  const text = Buffer.from(`<svg width="1999" height="777" xmlns="http://www.w3.org/2000/svg">
    <text x="232" y="648" fill="#222" font-family="sans-serif" font-size="${nameSize}">${escapeXml(name)}</text>
    <text x="320" y="712" fill="#222" font-family="sans-serif" font-size="19">${id}</text>
  </svg>`);
  const qr = await QRCode.toBuffer(qrContent, { type: 'png', width: 222, margin: 4, errorCorrectionLevel: 'M' });
  return sharp('ritiro/Website Punktekarte.png')
    .composite([{ input: qr, left: 303, top: 347 }, { input: text, left: 0, top: 0 }])
    .png()
    .toBuffer();
}
