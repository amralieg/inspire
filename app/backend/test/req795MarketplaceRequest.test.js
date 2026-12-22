const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

async function send(workspace, body) {
  const srv = await listen(makeApp({ forwardedToken: 'person-tok', workspace }).app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/marketplace/request`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return { status: resp.status, data: await resp.json() };
  } finally { await srv.close(); }
}

test('REQ-795: Request Access files the listing request through the Marketplace API through the workspace', async () => {
  const seen = [];
  const got = await send(({ path, method, token, body }) => {
    seen.push({ path, method, token, body });
    if (path === '/api/2.1/marketplace-consumer/listings/l%201/personalization-requests') return [{ id: 'r1' }];
    return undefined;
  }, { listing_id: 'l 1' });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.sent, true);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].method, 'POST');
});

test('REQ-795: a refused request answers sent false with the reason and the listing link, never a thrown error', async () => {
  const got = await send(({ path }) => (path.includes('personalization-requests') ? [{ error_code: 'PERMISSION_DENIED', message: 'Terms must be accepted' }, 403] : undefined), { listing_id: 'l1' });
  assert.equal(got.status, 200);
  assert.equal(got.data.sent, false);
  assert.match(got.data.reason, /Terms must be accepted/);
  assert.match(got.data.url, /\/marketplace\/consumer\/listings\/l1$/);
});

test('REQ-795: no listing is a 400', async () => {
  assert.equal((await send(() => undefined, {})).status, 400);
});
