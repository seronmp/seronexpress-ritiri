import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/worker.js';

test('worker forwards the public ritiri alias and other app routes to Vercel', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async request => {
    requests.push(request);
    return new Response('ok');
  });

  for (const path of ['/seronexpress/ritiri?t=example', '/seronexpress/ritiri/', '/seronexpress/api/login']) {
    await worker.fetch(new Request(`https://seron-app.com${path}`));
  }

  assert.deepEqual(requests.map(request => request.url), [
    'https://seronexpress-ritiri.vercel.app/seronexpress/ritiro?t=example',
    'https://seronexpress-ritiri.vercel.app/seronexpress/ritiro',
    'https://seronexpress-ritiri.vercel.app/seronexpress/api/login',
  ]);
  assert.equal(requests[0].headers.get('x-forwarded-host'), 'seron-app.com');
});
