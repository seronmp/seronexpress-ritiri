'use client';
import { useEffect, useRef, useState } from 'react';
import { BASE_PATH } from '../../lib/base-path.mjs';
import { scanToken } from '../../lib/scan-token.mjs';

export default function Ritiro() {
  const [authed, setAuthed] = useState(null);
  const [username, setUsername] = useState('');
  const [pw, setPw] = useState('');
  const [tk, setTk] = useState('');
  const [card, setCard] = useState(null);
  const [hist, setHist] = useState([]);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState({ t: '', c: '' });
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const scanInput = useRef(null);

  async function load(token, keepMsg = false) {
    if (!keepMsg) setMsg({ t: '', c: '' });
    const code = scanToken(token);
    if (!code) { setMsg({ t: 'Ungültiger Code.', c: 'err' }); return false; }
    try {
      const r = await fetch(BASE_PATH + '/api/card?t=' + encodeURIComponent(code));
      if (r.status === 401) { setAuthed(false); return false; }
      const j = await r.json();
      if (!r.ok) { setCard(null); setMsg({ t: j.error || 'Fehler bei der Suche.', c: 'err' }); return false; }
      setCard(j.card); setHist(j.history);
      return true;
    } catch {
      setMsg({ t: 'Die Karte konnte nicht geladen werden. Bitte überprüfen Sie die Verbindung.', c: 'err' });
      return false;
    }
  }

  async function scanUrl() {
    const token = new URLSearchParams(location.search).get('t');
    if (token && await load(token)) {
      const url = new URL(location.href);
      url.searchParams.delete('t');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const r = await fetch(BASE_PATH + '/api/login');
        if (r.status === 401) { setAuthed(false); return; }
        if (!r.ok) throw new Error('Session check failed');
        setAuthed(true);
        scanUrl();
      } catch {
        setMsg({ t: 'Die Anmeldung konnte nicht überprüft werden. Bitte laden Sie die Seite neu.', c: 'err' });
      }
    })();
  }, []);

  async function login() {
    try {
      const r = await fetch(BASE_PATH + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username.trim(), password: pw }) });
      if (r.ok) {
        setAuthed(true); setPw(''); setMsg({ t: '', c: '' });
        scanUrl();
      } else setMsg({ t: r.status === 401 ? 'Ungültige Zugangsdaten.' : 'Anmeldung fehlgeschlagen.', c: 'err' });
    } catch {
      setMsg({ t: 'Anmeldung nicht möglich. Bitte überprüfen Sie die Verbindung.', c: 'err' });
    }
  }

  async function logout() {
    try {
      const r = await fetch(BASE_PATH + '/api/login', { method: 'DELETE' });
      if (!r.ok) throw new Error('Logout failed');
      setAuthed(false); setCard(null); setHist([]); setMsg({ t: '', c: '' });
    } catch {
      setMsg({ t: 'Abmeldung fehlgeschlagen.', c: 'err' });
    }
  }

  async function deduct(n) {
    if (!confirm(n + (n === 1 ? ' Abholung abziehen?' : ' Abholungen abziehen?'))) return;
    setBusy(true);
    try {
      const r = await fetch(BASE_PATH + '/api/deduct', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: card.token, amount: n, note }) });
      if (r.status === 401) { setAuthed(false); setMsg({ t: 'Die Sitzung ist abgelaufen.', c: 'err' }); return; }
      const j = await r.json();
      if (!r.ok) { setMsg({ t: j.error || 'Vorgang fehlgeschlagen.', c: 'err' }); return; }
      setNote('');
      setMsg({ t: n + ' abgezogen. Guthaben: ' + j.card.balance, c: 'ok' });
      setCard(j.card);
      await load(card.token, true);
    } catch {
      setMsg({ t: 'Verbindung unterbrochen: Die Abholung wurde möglicherweise bereits registriert. Prüfen Sie das Guthaben, bevor Sie es erneut versuchen.', c: 'err' });
    } finally {
      setBusy(false);
    }
  }

  async function cancelPickup() {
    if (!card?.latest_pickup_id || busy) return;
    if (!confirm('Letzte Abholung stornieren und das Guthaben wiederherstellen?')) return;
    setBusy(true);
    try {
      const r = await fetch(BASE_PATH + '/api/cancel-pickup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: card.token, pickupId: card.latest_pickup_id }),
      });
      if (r.status === 401) { setAuthed(false); setMsg({ t: 'Die Sitzung ist abgelaufen.', c: 'err' }); return; }
      const j = await r.json();
      if (!r.ok) {
        setMsg({ t: j.error || 'Stornierung fehlgeschlagen.', c: 'err' });
        await load(card.token, true);
        return;
      }
      setCard(j.card);
      setMsg({ t: 'Abholung storniert. Guthaben: ' + j.card.balance, c: 'ok' });
      await load(card.token, true);
    } catch {
      setMsg({ t: 'Verbindung unterbrochen: Prüfen Sie Guthaben und Verlauf, bevor Sie es erneut versuchen.', c: 'err' });
    } finally {
      setBusy(false);
    }
  }

  function again() { history.replaceState(null, '', location.pathname); setCard(null); setHist([]); setTk(''); setMsg({ t: '', c: '' }); scanInput.current?.focus(); }

  return (
    <>
      <header><span>SERON EXPRESS</span><h1>Paketabholung</h1></header>
      {authed === false && (
        <section className="card">
          <label htmlFor="username">Benutzername für Mitarbeitende</label>
          <input id="username" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} />
          <label htmlFor="pw">Password</label>
          <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && login()} />
          <button className="primary" onClick={login}>Anmelden</button>
        </section>
      )}
      {authed && (
        <section className="card">
          <a href={BASE_PATH + '/card'}>Neuer Kunde und Kundenkarte</a>
          <form onSubmit={async e => { e.preventDefault(); if (await load(tk)) setTk(''); }}>
            <label htmlFor="tk">Karte scannen</label>
            <input ref={scanInput} id="tk" autoFocus value={tk} onChange={e => setTk(scanToken(e.target.value) || e.target.value)} placeholder="QR-Code scannen oder Code einfügen" />
            <button className="primary" disabled={busy}>Karte suchen</button>
          </form>
        </section>
      )}
      {authed && card && (
        <section className="card">
          <div className="sub">{card.customer_name || card.email || 'Kunde'}</div>
          <div className="balance">{card.balance}</div>
          <div className="sub">verbleibende Abholungen</div>
          <label htmlFor="note">Notiz (optional)</label>
          <input id="note" maxLength={120} value={note} onChange={e => setNote(e.target.value)} placeholder="z. B. Paketdienst, Paketnummer" />
          <div className="row">
            <button disabled={busy || card.balance < 1} onClick={() => deduct(1)}>1 abziehen<small>bis 34×24×15</small></button>
            <button disabled={busy || card.balance < 2} onClick={() => deduct(2)}>2 abziehen<small>bis 120 cm</small></button>
            <button disabled={busy || card.balance < 3} onClick={() => deduct(3)}>3 abziehen<small>über 120 cm</small></button>
          </div>
          <ul>{hist.map(h => <li key={h.id}>{new Date(h.created_at).toLocaleString('de-DE')} · −{h.amount}{h.note ? ' · ' + h.note : ''}{h.cancelled_at ? ' · Storniert (' + new Date(h.cancelled_at).toLocaleString('de-DE') + ')' : ''}</li>)}</ul>
          {card.latest_pickup_id && <button className="ghost" disabled={busy} onClick={cancelPickup}>Letzte Abholung stornieren</button>}
        </section>
      )}
      <div className={'msg ' + msg.c} role="status">{msg.t}</div>
      {authed && <div style={{ textAlign: 'center', marginTop: 18 }}>
        <button className="ghost" disabled={busy} onClick={again}>Erneut scannen</button>
        <button className="ghost" disabled={busy} onClick={logout}>Abmelden</button>
      </div>}
    </>
  );
}
