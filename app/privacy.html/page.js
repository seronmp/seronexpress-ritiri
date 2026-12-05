'use client';
import { useState } from 'react';

const text = {
  it: {
    title: 'Informativa privacy – Tessera Seron Express',
    controllerTitle: 'Titolare del trattamento',
    scopeTitle: 'Dati raccolti e finalità',
    scope: "Seron S.r.l. tratta nome e cognome, indirizzo, numero di telefono, firma e registrazioni di utilizzo della tessera esclusivamente per l'emissione e la gestione delle tessere cliente Seron Express e per le comunicazioni operative legate al servizio.",
    basisTitle: 'Base giuridica',
    basis: "Il trattamento si basa sull'esecuzione di un contratto o di misure precontrattuali (art. 6, par. 1, lett. b GDPR) e sul consenso dell'interessato ove richiesto (art. 6, par. 1, lett. a GDPR).",
    retentionTitle: 'Conservazione e destinatari',
    retention: "I dati sono conservati per la validità della tessera o fino alla richiesta di cancellazione. Non vengono condivisi con terzi per finalità di marketing.",
    rightsTitle: 'Diritti',
    rights: "L'interessato può esercitare i diritti previsti dagli articoli 15–22 GDPR, inclusi accesso, rettifica e cancellazione, scrivendo a info@seron-app.com.",
    version: 'Versione 1.0',
  },
  de: {
    title: 'Datenschutzerklärung – Seron Express-Kundenkarte',
    controllerTitle: 'Verantwortlicher',
    scopeTitle: 'Erhobene Daten und Zwecke',
    scope: 'Seron S.r.l. verarbeitet Vor- und Nachname, Adresse, Telefonnummer, Unterschrift und Aufzeichnungen über die Kartennutzung ausschließlich zur Ausstellung und Verwaltung von Seron Express-Kundenkarten sowie für direkt damit verbundene Service-Mitteilungen.',
    basisTitle: 'Rechtsgrundlage',
    basis: 'Die Verarbeitung erfolgt zur Erfüllung eines Vertrags oder vorvertraglicher Maßnahmen (Art. 6 Abs. 1 lit. b DSGVO) sowie, soweit erforderlich, auf Grundlage der Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).',
    retentionTitle: 'Speicherung und Empfänger',
    retention: 'Die Daten werden für die Gültigkeitsdauer der Karte oder bis zu einem Löschungsantrag gespeichert. Sie werden nicht für Marketingzwecke an Dritte weitergegeben.',
    rightsTitle: 'Rechte',
    rights: 'Betroffene können ihre Rechte gemäß Art. 15–22 DSGVO, einschließlich Auskunft, Berichtigung und Löschung, unter info@seron-app.com geltend machen.',
    version: 'Version 1.0',
  },
};

export default function PrivacyPolicy() {
  const [language, setLanguage] = useState('de');
  const t = text[language];
  return <div lang={language}>
    <header><span>SERON EXPRESS</span><h1>{t.title}</h1></header>
    <section className="card">
      <label htmlFor="policy-language">Lingua / Sprache</label>
      <select id="policy-language" value={language} onChange={e => setLanguage(e.target.value)}>
        <option value="it">Italiano</option><option value="de">Deutsch</option>
      </select>
      <p>{t.version}</p>
      <h2>{t.controllerTitle}</h2>
      <p>Seron S.r.l.<br />Malles Venosta / Mals (BZ)<br />P.IVA / MwSt.-Nr. 03215630215<br />REA BZ-241706<br /><a href="mailto:info@seron-app.com">info@seron-app.com</a></p>
      <h2>{t.scopeTitle}</h2><p>{t.scope}</p>
      <h2>{t.basisTitle}</h2><p>{t.basis}</p>
      <h2>{t.retentionTitle}</h2><p>{t.retention}</p>
      <h2>{t.rightsTitle}</h2><p>{t.rights}</p>
    </section>
  </div>;
}
