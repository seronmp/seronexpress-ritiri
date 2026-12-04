// Cloudflare Worker: inoltra seron-app.com/seronexpress/* all'app Next.js su Vercel.
// Imposta ORIGIN con l'indirizzo del progetto Vercel (es. seron-ritiri.vercel.app).
const ORIGIN = 'seron-ritiri.vercel.app';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const publicHost = url.host;
    url.hostname = ORIGIN;
    url.port = '';
    const upstream = new Request(url, request);
    upstream.headers.set('x-forwarded-host', publicHost);
    const response = await fetch(upstream, { redirect: 'manual' });
    const location = response.headers.get('location');
    if (!location) return response;
    const headers = new Headers(response.headers);
    headers.set('location', location.replace('https://' + ORIGIN, 'https://' + publicHost));
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};
