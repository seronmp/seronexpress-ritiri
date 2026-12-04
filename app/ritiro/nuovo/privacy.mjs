export const POLICY_URL = 'https://www.seron-app.com/seronexpress/privacy.html';
export const POLICY_VERSION = '1.0';

export const privacy = {
  it: {
    notice: "Informativa breve (Art. 13 GDPR): I dati inseriti (nome, cognome, indirizzo e numero di telefono) sono trattati da Seron S.r.l. (Malles Venosta, BZ – P.IVA 03215630215) esclusivamente per l'emissione, la gestione e l'utilizzo della tessera Seron Express e per comunicazioni operative legate al servizio. Informativa completa: https://www.seron-app.com/seronexpress/privacy.html (v1.0).",
    consent: "Ho letto l'informativa sulla privacy e acconsento al trattamento dei miei dati per l'emissione e la gestione della tessera Seron Express.",
  },
  de: {
    notice: 'Kurzinformation (Art. 13 DSGVO): Die angegebenen Daten (Vor- und Nachname, Adresse und Telefonnummer) werden von Seron S.r.l. (Mals, BZ – MwSt.-Nr. 03215630215) ausschließlich zur Ausstellung, Verwaltung und Nutzung der Seron Express-Kundenkarte sowie für direkt damit verbundene Service-Mitteilungen verarbeitet. Vollständige Datenschutzerklärung: https://www.seron-app.com/seronexpress/privacy.html (v1.0).',
    consent: 'Ich habe die Datenschutzerklärung gelesen und stimme der Verarbeitung meiner Daten zur Ausstellung und Verwaltung der Seron Express-Karte zu.',
  },
};

const escape = text => String(text).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

export function signedDocument(data, logo) {
  const p = privacy[data.language];
  if (typeof logo !== 'string' || !logo.startsWith('data:image/png;base64,')) throw new Error('Logo non valido');
  const labels = data.language === 'de'
    ? { title: 'Datenschutz und Einwilligung', name: 'Vor- und Nachname', address: 'Adresse', phone: 'Telefon', date: 'Datum', signature: 'Unterschrift' }
    : { title: 'Privacy e consenso', name: 'Nome e cognome', address: 'Indirizzo', phone: 'Telefono', date: 'Data', signature: 'Firma' };
  const signature = data.signatureType === 'canvas_drawn'
    ? `<img class="signature" alt="${labels.signature}" src="${escape(data.signature)}" width="600" height="180">`
    : `<p>${escape(data.signature)}</p>`;
  return `<!doctype html><html lang="${escape(data.language)}"><head><meta charset="utf-8"><title>Privacy - ${escape(data.id)}</title><style>
@page{size:A4;margin:15mm}
*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#111;line-height:1.4;margin:0;font-size:10pt}
.sheet{min-height:267mm;display:flex;flex-direction:column;max-width:180mm;margin:0 auto}
.logo{width:60mm;height:auto;max-width:100%}h1{font-size:16pt;margin:5mm 0}
p{margin:2.5mm 0;overflow-wrap:anywhere}.signature{display:block;width:90mm;max-width:100%;height:auto}
footer{margin-top:auto;padding-top:5mm;border-top:1px solid #6a306d;text-align:center;font-size:9pt}
@media screen{body{background:#eee;padding:15mm}.sheet{background:white;padding:15mm;min-height:267mm;max-width:210mm}}
</style></head><body><main class="sheet"><header><img class="logo" src="${escape(logo)}" alt="Seron"></header>
<h1>${labels.title}</h1><p>${escape(p.notice)}</p>
<p><a href="${POLICY_URL}">${POLICY_URL}</a> (v${POLICY_VERSION})</p>
<p>${escape(p.consent)} ✓</p><p>${labels.name}: ${escape(data.name)}</p><p>${labels.address}: ${escape(data.address)}</p>
<p>${labels.phone}: ${escape(data.phone)}</p><p>ID: ${escape(data.id)}</p>
<p>${labels.date}: ${escape(data.signedAt)}</p><p>${labels.signature} (${escape(data.signatureType)}):</p>${signature}
<footer>Seron GmbH · Glurnserstr. 20 · 39024 Mals (BZ)<br>PI e CF / MwSt.-Nr. und Steuernr.: IT03215630215</footer>
</main></body></html>`;
}
