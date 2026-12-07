// REQ-594d: GET /value/marketplace through the real route with a fake workspace: Request Access while the share is not installed, then the catalog once it is.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const LISTING = { id: 'l1', summary: { name: 'Consumer price index', provider_name: 'Open Stats', subtitle: 'inflation' }, share: 'open_stats_cpi' };
const worldWith = (installations) => ({ workspace: ({ path }) => {
  if (path.startsWith('/api/2.1/marketplace-consumer/installations')) return [{ installations }];
  if (path.startsWith('/api/2.1/marketplace-consumer/search-listings')) return [{ listings: [LISTING] }];
  return undefined;
} });
async function get(state, query) {
  const srv = await listen(makeApp({ forwardedToken: 'person-tok', ...state }).app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/marketplace${query}`);
    return { status: resp.status, data: await resp.json() };
  } finally { await srv.close(); }
}

test('REQ-594d: not installed gives request_access with the listing link; installed gives the catalog to read', async () => {
  const q = '?factor=inflation&label=Inflation';
  const before = await get(worldWith([]), q);
  assert.equal(before.status, 200, JSON.stringify(before.data));
  assert.equal(before.data.listings.length, 1);
  assert.equal(before.data.listings[0].state, 'request_access');
  assert.match(before.data.listings[0].url, /marketplace/i);
  const after = await get(worldWith([{ listing_id: 'l1', catalog_name: 'cpi_catalog', share_name: 'open_stats_cpi' }]), q);
  assert.equal(after.data.listings[0].state, 'installed');
  assert.equal(after.data.listings[0].catalog, 'cpi_catalog');
});

test('REQ-594d: no factor is a 400; a workspace without Marketplace gives no listings', async () => {
  assert.equal((await get(worldWith([]), '')).status, 400);
  const none = await get({ workspace: () => [{ error_code: 'NOT_FOUND' }, 404] }, '?factor=inflation');
  assert.deepEqual(none.data, { listings: [] });
});
