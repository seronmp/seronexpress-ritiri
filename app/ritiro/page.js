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
    if (!code) { setMsg({ t: 'Codice non valido.', c: 'err' }); return false; }
    try {
      const r = await fetch(BASE_PATH + '/api/card?t=' + encodeURIComponent(code));
      if (r.status === 401) { setAuthed(false); return false; }
      const j = await r.json();
      if (!r.ok) { setCard(null); setMsg({ t: j.error || 'Errore durante la ricerca.', c: 'err' }); return false; }
      setCard(j.card); setHist(j.history);
      return true;
    } catch {
      setMsg({ t: 'Impossibile caricare la carta. Controlla la connessione.', c: 'err' });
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
        setMsg({ t: 'Impossibile verificare la sessione. Ricarica la pagina.', c: 'err' });
      }
    })();
  }, []);

  async function login() {
    try {
      const r = await fetch(BASE_PATH + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username.trim(), password: pw }) });
      if (r.ok) {
        setAuthed(true); setPw(''); setMsg({ t: '', c: '' });
        scanUrl();
      } else setMsg({ t: r.status === 401 ? 'Credenziali non valide.' : 'Accesso non riuscito.', c: 'err' });
    } catch {
      setMsg({ t: 'Impossibile accedere. Controlla la connessione.', c: 'err' });
    }
  }

  async function logout() {
    try {
      const r = await fetch(BASE_PATH + '/api/login', { method: 'DELETE' });
      if (!r.ok) throw new Error('Logout failed');
      setAuthed(false); setCard(null); setHist([]); setMsg({ t: '', c: '' });
    } catch {
      setMsg({ t: 'Disconnessione non riuscita.', c: 'err' });
    }
  }

  async function deduct(n) {
    if (!confirm('Scalare ' + n + (n === 1 ? ' ritiro?' : ' ritiri?'))) return;
    setBusy(true);
    try {
      const r = await fetch(BASE_PATH + '/api/deduct', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: card.token, amount: n, note }) });
      if (r.status === 401) { setAuthed(false); setMsg({ t: 'Sessione scaduta.', c: 'err' }); return; }
      const j = await r.json();
      if (!r.ok) { setMsg({ t: j.error || 'Operazione non riuscita.', c: 'err' }); return; }
      setNote('');
      setMsg({ t: 'Scalati ' + n + '. Saldo: ' + j.card.balance, c: 'ok' });
      setCard(j.card);
      await load(card.token, true);
    } catch {
      setMsg({ t: 'Connessione interrotta: il ritiro potrebbe essere stato registrato. Controlla il saldo prima di riprovare.', c: 'err' });
    } finally {
      setBusy(false);
    }
  }

  async function cancelPickup() {
    if (!card?.latest_pickup_id || busy) return;
    if (!confirm('Annullare l’ultimo ritiro e ripristinare il saldo?')) return;
    setBusy(true);
    try {
      const r = await fetch(BASE_PATH + '/api/cancel-pickup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: card.token, pickupId: card.latest_pickup_id }),
      });
      if (r.status === 401) { setAuthed(false); setMsg({ t: 'Sessione scaduta.', c: 'err' }); return; }
      const j = await r.json();
      if (!r.ok) {
        setMsg({ t: j.error || 'Annullamento non riuscito.', c: 'err' });
        await load(card.token, true);
        return;
      }
      setCard(j.card);
      setMsg({ t: 'Ritiro annullato. Saldo: ' + j.card.balance, c: 'ok' });
      await load(card.token, true);
    } catch {
      setMsg({ t: 'Connessione interrotta: controlla il saldo e lo storico prima di riprovare.', c: 'err' });
    } finally {
      setBusy(false);
    }
  }

  function again() { history.replaceState(null, '', location.pathname); setCard(null); setHist([]); setTk(''); setMsg({ t: '', c: '' }); scanInput.current?.focus(); }

  return (
    <>
      <header><span>SERON EXPRESS</span><h1>Ritiro pacchi</h1></header>
      {authed === false && (
        <section className="card">
          <label htmlFor="username">Nome utente staff</label>
          <input id="username" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} />
          <label htmlFor="pw">Password</label>
          <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && login()} />
          <button className="primary" onClick={login}>Accedi</button>
        </section>
      )}
      {authed && (
        <section className="card">
          <a href={BASE_PATH + '/card'}>Nuovo cliente e tessera</a>
          <form onSubmit={async e => { e.preventDefault(); if (await load(tk)) setTk(''); }}>
            <label htmlFor="tk">Scansiona carta</label>
            <input ref={scanInput} id="tk" autoFocus value={tk} onChange={e => setTk(scanToken(e.target.value) || e.target.value)} placeholder="Scansiona il QR oppure incolla il codice" />
            <button className="primary" disabled={busy}>Cerca carta</button>
          </form>
        </section>
      )}
      {authed && card && (
        <section className="card">
          <div className="sub">{card.customer_name || card.email || 'Cliente'}</div>
          <div className="balance">{card.balance}</div>
          <div className="sub">ritiri rimasti</div>
          <label htmlFor="note">Nota (facoltativa)</label>
          <input id="note" maxLength={120} value={note} onChange={e => setNote(e.target.value)} placeholder="es. corriere, numero pacco" />
          <div className="row">
            <button disabled={busy || card.balance < 1} onClick={() => deduct(1)}>Scala 1<small>fino a 34×24×15</small></button>
            <button disabled={busy || card.balance < 2} onClick={() => deduct(2)}>Scala 2<small>fino a 120 cm</small></button>
            <button disabled={busy || card.balance < 3} onClick={() => deduct(3)}>Scala 3<small>oltre 120 cm</small></button>
          </div>
          <ul>{hist.map(h => <li key={h.id}>{new Date(h.created_at).toLocaleString('it-IT')} · −{h.amount}{h.note ? ' · ' + h.note : ''}{h.cancelled_at ? ' · Annullato (' + new Date(h.cancelled_at).toLocaleString('it-IT') + ')' : ''}</li>)}</ul>
          {card.latest_pickup_id && <button className="ghost" disabled={busy} onClick={cancelPickup}>Annulla ultimo ritiro</button>}
        </section>
      )}
      <div className={'msg ' + msg.c} role="status">{msg.t}</div>
      {authed && <div style={{ textAlign: 'center', marginTop: 18 }}>
        <button className="ghost" disabled={busy} onClick={again}>Nuova scansione</button>
        <button className="ghost" disabled={busy} onClick={logout}>Esci</button>
      </div>}
    </>
  );
}
