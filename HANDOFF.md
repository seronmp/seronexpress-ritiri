# Handoff – stato al 2026-12-04

## Funziona (testato in locale)
- App Next.js + Neon, servita sotto `/seronexpress` (`basePath` in `next.config.mjs`, costante in `lib/base-path.mjs`).
- Locale: `npm run dev` → `http://localhost:3000/seronexpress/ritiro` (Codespace: porta 3000 + `/seronexpress/ritiro`).
- Il QR delle nuove carte contiene **solo il token** (`tools/render-card.mjs`, `app/api/customers/[id]/card/route.js`).
- Lo scanner scrive tutto in MAIUSCOLO: ricerca carta e scalatura ignorano le maiuscole (`upper(token)` in `app/api/card/route.js` e `app/api/deduct/route.js`). I vecchi QR con link sono ancora accettati (`lib/scan-token.mjs`, chiave `t`/`T`).
- La scansione (Invio) **cerca soltanto** la carta e mostra il saldo; si scala con i pulsanti Scala 1/2/3 (`app/ritiro/page.js`).
- Route pubbliche mantenute: `/seronexpress/card` (modulo nuovo cliente) e `/seronexpress/privacy.html` (URL già salvato nelle carte). Vecchi link `/seronexpress/card?t=...` → `/ritiro`.
- Build (`npm run build`) e test (`node --test tools/card.test.mjs tools/customer.test.mjs`) passano. Il test di integrazione col database non è stato eseguito (`CUSTOMER_INTEGRATION_TEST=1`).

## Da fare: pubblicare su seron-app.com/seronexpress
Scelta: app su **Vercel**, **Cloudflare Worker** inoltra `seron-app.com/seronexpress/*` (il dominio ha già un altro sito).
1. Vercel: importare il repo GitHub (Next.js, Node), impostare `DATABASE_URL` e `SESSION_SECRET`; verificare `https://<progetto>.vercel.app/seronexpress/ritiro`.
2. Cloudflare: creare un Worker da `cloudflare/worker.js`, impostare `ORIGIN` sul dominio Vercel (ora c'è un segnaposto `seron-ritiri.vercel.app`).
3. Aggiungere le route `seron-app.com/seronexpress/*` e `www.seron-app.com/seronexpress/*`.
4. Verificare `/seronexpress/ritiro`, `/seronexpress/card`, `/seronexpress/privacy.html` sul dominio pubblico, scaricare una nuova carta e scansionarla.

## Note
- Nulla è ancora committato/pushato (repo: seronmp/seronexpress-ritiri, solo "Initial commit").
- Non committare `db/.env.local`, `carte.csv`, `qr_*.png`.
- Lo scanner del cliente converte in maiuscolo: se possibile disattivare Caps Lock/conversione nelle sue impostazioni.
- Un token di prova è stato condiviso in chat: se appartiene a una carta reale, sostituirlo.
- Dettagli di deploy anche nel `README.md` (sezione "Pubblicazione").
