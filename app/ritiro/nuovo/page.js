'use client';
import { useEffect, useRef, useState } from 'react';
import { BASE_PATH } from '../../../lib/base-path.mjs';
import { privacy, signedDocument, POLICY_URL } from './privacy.mjs';

const messages = {
  de: {
    title: 'Neuer Kunde', name: 'Vor- und Nachname', address: 'Adresse', phone: 'Telefonnummer',
    signature: 'Unterschrift des Kunden', draw: 'Zeichnen', type: 'Vollständigen Namen eingeben',
    clear: 'Unterschrift löschen', signatureName: 'Vor- und Nachname der unterschreibenden Person',
    required: 'Einwilligung und Unterschrift des Kunden sind erforderlich.',
    sessionCheck: 'Die Anmeldung konnte nicht überprüft werden. Bitte laden Sie die Seite neu.',
    expired: 'Die Sitzung ist abgelaufen. Melden Sie sich an und versuchen Sie es erneut.',
    createError: 'Erstellung fehlgeschlagen.', invalid: 'Bitte prüfen Sie die Angaben, Einwilligung und Unterschrift.',
    conflict: 'Diese Anfrage ist bereits anderen Daten zugeordnet.',
    network: 'Verbindung unterbrochen. Die Karte wurde möglicherweise bereits erstellt: Versuchen Sie es mit denselben Daten erneut, ohne die Seite neu zu laden.',
    popup: 'Druckfenster konnte nicht geöffnet werden. Erlauben Sie Pop-ups und versuchen Sie es erneut.',
    printError: 'Druck konnte nicht vorbereitet werden. Laden Sie das Formular herunter und drucken Sie die Datei.',
    downloadError: 'Das Formular konnte nicht heruntergeladen werden. Bitte versuchen Sie es erneut.',
    loginNeeded: 'Mitarbeiteranmeldung erforderlich.', loginLink: 'In einem anderen Tab anmelden', verify: 'Anmeldung prüfen',
    notVerified: 'Anmeldung nicht bestätigt. Bitte anmelden und erneut versuchen.', checkError: 'Anmeldung konnte nicht überprüft werden.',
    retryHint: 'Erneut mit denselben Daten versuchen: Die Anfrage wurde möglicherweise bereits registriert.',
    retry: 'Erstellung erneut versuchen', create: 'Kunde und Karte erstellen', created: 'Kunde erstellt',
    createdInfo: 'Einwilligung und Unterschrift wurden gespeichert. Drucken oder laden Sie das Formular und die Karte herunter, bevor Sie diese Seite verlassen.',
    cardDownload: 'Karte als PNG herunterladen', print: 'Unterschriebenes Datenschutzformular drucken',
    download: 'Unterschriebenes Datenschutzformular herunterladen', back: 'Zurück zu den Abholungen',
  },
  it: {
    title: 'Nuovo cliente', name: 'Nome e cognome', address: 'Indirizzo', phone: 'Numero di telefono',
    signature: 'Firma del cliente', draw: 'Disegna', type: 'Digita il nome completo',
    clear: 'Cancella firma', signatureName: 'Nome e cognome della persona che firma',
    required: 'Il consenso e la firma del cliente sono obbligatori.',
    sessionCheck: 'Impossibile verificare la sessione. Ricarica la pagina.',
    expired: 'Sessione scaduta. Accedi e riprova.',
    createError: 'Creazione non riuscita.', invalid: 'Controlla i dati, il consenso e la firma.',
    conflict: 'Questa richiesta è già associata a dati diversi.',
    network: 'Connessione interrotta. La carta potrebbe essere stata creata: riprova con gli stessi dati, senza ricaricare la pagina.',
    popup: 'Impossibile aprire la stampa. Consenti le finestre popup e riprova.',
    printError: 'Impossibile preparare la stampa. Scarica il modulo e stampalo dal file.',
    downloadError: 'Impossibile scaricare il modulo. Riprova.',
    loginNeeded: 'Accesso staff richiesto.', loginLink: 'Accedi in un’altra scheda', verify: 'Verifica accesso',
    notVerified: 'Accesso non verificato. Accedi e riprova.', checkError: 'Impossibile verificare la sessione.',
    retryHint: 'Riprova con gli stessi dati: la richiesta potrebbe essere già stata registrata.',
    retry: 'Riprova creazione', create: 'Crea cliente e tessera', created: 'Cliente creato',
    createdInfo: 'Il consenso e la firma sono stati registrati. Stampa o scarica il modulo e la tessera prima di lasciare questa pagina.',
    cardDownload: 'Scarica tessera PNG', print: 'Stampa modulo privacy firmato',
    download: 'Scarica modulo privacy firmato', back: 'Torna ai ritiri',
  },
};

export default function NewCustomer() {
  const [authenticated, setAuthenticated] = useState(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [language, setLanguage] = useState('de');
  const [consent, setConsent] = useState(false);
  const [signatureType, setSignatureType] = useState('canvas_drawn');
  const [typedSignature, setTypedSignature] = useState('');
  const [hasDrawing, setHasDrawing] = useState(false);
  const [pending, setPending] = useState(null);
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canvas = useRef(null);
  const drawing = useRef(false);
  const submitting = useRef(false);
  const t = messages[language];

  useEffect(() => {
    fetch(BASE_PATH + '/api/login').then(r => {
      if (r.status === 401) { setAuthenticated(false); return; }
      if (!r.ok) throw new Error('Session check failed');
      setAuthenticated(true);
    }).catch(() => setError(messages.de.sessionCheck));
  }, []);

  function point(event) {
    const rect = canvas.current.getBoundingClientRect();
    return [(event.clientX - rect.left) * canvas.current.width / rect.width,
      (event.clientY - rect.top) * canvas.current.height / rect.height];
  }
  function startDrawing(event) {
    if (pending || busy) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    const context = canvas.current.getContext('2d');
    const [x, y] = point(event);
    context.beginPath();
    context.moveTo(x, y);
  }
  function moveDrawing(event) {
    if (!drawing.current) return;
    event.preventDefault();
    const context = canvas.current.getContext('2d');
    const [x, y] = point(event);
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.strokeStyle = '#111';
    context.lineTo(x, y);
    context.stroke();
    setHasDrawing(true);
  }
  function clearDrawing() {
    const context = canvas.current.getContext('2d');
    context.clearRect(0, 0, canvas.current.width, canvas.current.height);
    setHasDrawing(false);
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    if (!consent || (signatureType === 'canvas_drawn' ? !hasDrawing : !typedSignature.trim())) {
      setError(t.required);
      return;
    }
    const data = pending || {
      id: crypto.randomUUID(), name: name.trim(), address: address.trim(), phone: phone.trim(),
      language, consent: true, signatureType,
      signature: signatureType === 'canvas_drawn' ? canvas.current.toDataURL('image/png') : typedSignature.trim(),
    };
    setPending(data);
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const r = await fetch(BASE_PATH + '/api/customers', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: data.id, full_name: data.name, address: data.address, phone: data.phone,
          consent_accepted: data.consent, language: data.language,
          signature_method: data.signatureType, signature_data: data.signature,
        }),
      });
      if (r.status === 401) { setAuthenticated(false); setError(t.expired); return; }
      const result = await r.json();
      if (!r.ok) {
        if (r.status === 400) setPending(null);
        setError(r.status === 400 ? t.invalid : r.status === 409 ? t.conflict : t.createError);
        return;
      }
      setCreated({ ...data, signedAt: result.consented_at });
    } catch {
      setError(t.network);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  async function printableDocument() {
    const response = await fetch(BASE_PATH + '/seron-logo.png');
    if (!response.ok) throw new Error('Logo fetch failed');
    const logo = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      response.blob().then(blob => reader.readAsDataURL(blob)).catch(reject);
    });
    return signedDocument(created, logo);
  }

  async function downloadPrivacy() {
    try {
      const blob = new Blob([await printableDocument()], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `privacy-${created.id}.html`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError('');
    } catch {
      setError(t.downloadError);
    }
  }

  async function printPrivacy() {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      setError(t.popup);
      return;
    }
    setError('');
    try {
      printWindow.document.open();
      printWindow.document.write(await printableDocument());
      printWindow.document.close();
      await Promise.all(Array.from(printWindow.document.images, image => image.decode()));
      printWindow.focus();
      printWindow.print();
    } catch {
      printWindow.close();
      setError(t.printError);
    }
  }

  return <div lang={language}>
    <header><img src={BASE_PATH + '/seron-logo.png'} alt="Seron" className="form-logo" /><h1>{t.title}</h1></header>
    <label htmlFor="language">Sprache / Lingua</label>
    <select id="language" disabled={busy || !!pending || !!created} value={language} onChange={e => { setLanguage(e.target.value); setConsent(false); setError(''); }}>
      <option value="de">Deutsch</option><option value="it">Italiano</option>
    </select>
    {authenticated === false && <p>{t.loginNeeded} <a href={BASE_PATH + '/ritiro'} target="_blank" rel="noreferrer">{t.loginLink}</a>, <button type="button" className="ghost" onClick={async () => {
      try {
        const r = await fetch(BASE_PATH + '/api/login');
        if (r.ok) { setAuthenticated(true); setError(''); }
        else setError(t.notVerified);
      } catch {
        setError(t.checkError);
      }
    }}>{t.verify}</button>.</p>}
    {authenticated && !created && <form className="card" onSubmit={submit}>
      <fieldset disabled={busy || !!pending} style={{ border: 0, margin: 0, padding: 0 }}>
        <label htmlFor="name">{t.name}</label>
        <input id="name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} />
        <label htmlFor="address">{t.address}</label>
        <input id="address" required maxLength={200} value={address} onChange={e => setAddress(e.target.value)} />
        <label htmlFor="phone">{t.phone}</label>
        <input id="phone" type="tel" required maxLength={40} value={phone} onChange={e => setPhone(e.target.value)} />
        <p>{privacy[language].notice.split(POLICY_URL)[0]}<a href={POLICY_URL} target="_blank" rel="noreferrer">{POLICY_URL}</a>{privacy[language].notice.split(POLICY_URL)[1]}</p>
        <label className="privacy-consent"><input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} /> {privacy[language].consent}</label>
        <label htmlFor="signatureType">{t.signature}</label>
        <select id="signatureType" value={signatureType} onChange={e => setSignatureType(e.target.value)}>
          <option value="canvas_drawn">{t.draw}</option><option value="typed_name">{t.type}</option>
        </select>
        <div hidden={signatureType !== 'canvas_drawn'}>
          <canvas ref={canvas} width="600" height="180" className="signature" aria-label={t.signature} onPointerDown={startDrawing}
            onPointerMove={moveDrawing} onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }} />
          <button type="button" className="ghost" onClick={clearDrawing}>{t.clear}</button>
        </div>
        {signatureType === 'typed_name' && <input aria-label={t.signatureName} maxLength={100} required value={typedSignature} onChange={e => setTypedSignature(e.target.value)} />}
      </fieldset>
      {pending && <p>{t.retryHint}</p>}
      <button className="primary" disabled={busy}>{pending ? t.retry : t.create}</button>
    </form>}
    {created && <section className="card">
      <h2>{t.created}</h2>
      <p>{t.createdInfo}</p>
      <a className="download" href={BASE_PATH + '/api/customers/' + created.id + '/card'}>{t.cardDownload}</a>
      <button className="primary" type="button" onClick={printPrivacy}>{t.print}</button>
      <button className="primary" type="button" onClick={downloadPrivacy}>{t.download}</button>
    </section>}
    <div className="msg err" role="alert">{error}</div>
    <p><a href={BASE_PATH + '/ritiro'}>{t.back}</a></p>
  </div>;
}
