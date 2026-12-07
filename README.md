# Seron Express – Ritiri (Next.js + Neon)

1. Esegui `db/schema.sql` e poi `db/cancel-pickup.sql` nel Neon SQL Editor. Su un database già esistente esegui `db/customer-contact.sql`, `db/cancel-pickup.sql` e `db/staff-consent.sql` prima dell'avvio.
2. Configura `DATABASE_URL` e `SESSION_SECRET` in `db/.env.local`. Non pubblicare mai questo file.
3. Esegui `npm install` e poi `npm run dev`.
4. Crea un account individuale per ogni addetto con `npm run create-staff -- USERNAME`. La password casuale è mostrata una sola volta: conservala e comunicala in modo sicuro. La vecchia password condivisa e le vecchie sessioni non sono più valide. Per disattivare un account, imposta `active = false` nella tabella `staff`; le sue sessioni vengono immediatamente rifiutate.
5. Apri `/ritiro` e accedi con username e password individuali. L'interfaccia dei ritiri è in tedesco. Scansiona il QR nella casella con uno scanner che invia Invio: la scansione cerca la carta e mostra il saldo senza scalare nulla. Poi usa **1/2/3 abziehen** per registrare il ritiro. **Letzte Abholung stornieren** ripristina il saldo dopo conferma; il ritiro annullato rimane nello storico. Sono accettati anche i vecchi QR contenenti un link.
6. L'app è servita sotto `/seronexpress` (`basePath` in `next.config.mjs`): in locale apri `http://localhost:3000/seronexpress/ritiro`. I nuovi QR contengono solo il token; i vecchi link `/seronexpress/card?t=...` vengono reindirizzati a `/ritiro`.
7. In hosting, configura `DATABASE_URL` e `SESSION_SECRET` come environment variables e usa `npm run build` / `npm start`. La connessione Neon rimane sul server.

## Nuovo cliente e privacy

Dopo l'accesso, **Nuovo cliente e tessera** su `/seronexpress/card` raccoglie nome, indirizzo e telefono, richiede la spunta di consenso e una firma disegnata o digitata, e crea una carta con 20 ritiri. Seleziona la lingua dell'informativa prima della firma. Il consenso, la versione dell'informativa, la lingua, la firma, l'orario e l'identificativo dell'addetto sono salvati in Neon insieme alla carta. Le carte precedenti non vengono modificate retroattivamente.

Il modulo e la pagina informativa sono predefiniti in tedesco, con scelta dell'italiano. Stampa o scarica il modulo privacy firmato in formato A4 con logo e dati aziendali, e scarica il PNG dalla schermata di conferma **prima di chiuderla**. Per la stampa occorre consentire le finestre popup. I dati e la firma sono conservati in Neon, ma l'app non offre ancora la rigenerazione del modulo dopo aver chiuso la pagina. Conserva la stampa o il file in modo sicuro secondo le procedure aziendali. Il PNG può essere inviato manualmente su WhatsApp. In caso di connessione interrotta riprova sulla stessa schermata, senza ricaricarla, per evitare duplicati.

Per riscaricare il PNG di una carta esistente, accedi come staff e apri `/seronexpress/api/customers/<UUID>/card`, sostituendo `<UUID>` con l'ID della carta in Neon. Il PNG mostra il nome e l'ID; il QR contiene il token. Il font incluso nell'app è necessario per il testo anche negli ambienti server senza font di sistema.

L'informativa pubblica versione 1.0 è disponibile su `/seronexpress/privacy.html` dopo il deploy. Verifica che il dominio pubblico serva questa app e che la pagina sia raggiungibile prima dell'uso.

## Pubblicazione su seron-app.com/seronexpress (Vercel + Cloudflare)

1. Su Vercel importa il repository GitHub come progetto Next.js (Node.js, non Edge) e imposta le environment variables `DATABASE_URL` e `SESSION_SECRET`. Dopo il deploy verifica `https://<progetto>.vercel.app/seronexpress/ritiro`.
2. In Cloudflare crea un Worker con il contenuto di `cloudflare/worker.js`. `ORIGIN` è impostato su `seronexpress-ritiri.vercel.app`.
3. Nel Worker aggiungi le route `seron-app.com/seronexpress/*` e `www.seron-app.com/seronexpress/*` (zona `seron-app.com`). Il resto del sito continua a funzionare come prima.
4. Verifica `https://seron-app.com/seronexpress/ritiri`, `/seronexpress/ritiro`, `/seronexpress/card` e `/seronexpress/privacy.html` (l'URL dell'informativa è già salvato nelle carte). Il Worker inoltra `/ritiri` alla pagina `/ritiro` senza cambiare l'indirizzo nel browser.

Se cambi `BASE_PATH` in `lib/base-path.mjs` occorre un nuovo build.
