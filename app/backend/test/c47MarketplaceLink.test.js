// C47-CUJ-C-F04/F05 (REQ-594d): Request Access is an absolute workspace URL, and listings are read through the real search endpoint.
const test = require('node:test');
const assert = require('node:assert/strict');
const ML = require('../lib/marketplaceListings');
const { makeApp, listen } = require('./support/implementApp');

const LISTING = { id: 'l 1', summary: { name: 'Consumer price index', provider_name: 'Open Stats', subtitle: 'inflation' } };
async function get(paths) {
  const workspace = ({ path }) => {
    paths.push(path);
    if (path.startsWith('/api/2.1/marketplace-consumer/installations')) return [{ installations: [] }];
    if (path.startsWith('/api/2.1/marketplace-consumer/search-listings')) return [{ listings: [LISTING] }];
    return undefined;
  };
  const srv = await listen(makeApp({ forwardedToken: 'person-tok', workspace }).app);
  try { return await (await fetch(`${srv.url}/api/inspire/value/marketplace?factor=inflation&label=Inflation`)).json(); } finally { await srv.close(); }
}

test('C47-CUJ-C-F04: accessOf gives the listing page on the workspace host, never a relative path', () => {
  assert.equal(ML.accessOf({ id: 'a1', share: 's' }, [], 'https://ws.example').url, 'https://ws.example/marketplace/consumer/listings/a1');
  assert.equal(ML.accessOf({ id: 'a1', share: 's' }, [], 'https://ws.example/').url, 'https://ws.example/marketplace/consumer/listings/a1');
});

test('F04/F05: the route returns the absolute workspace link and searches with search-listings', async () => {
  const paths = [];
  const data = await get(paths);
  assert.equal(data.listings[0].url, 'https://workspace.example.com/marketplace/consumer/listings/l%201');
  assert.ok(paths.some((p) => p.startsWith('/api/2.1/marketplace-consumer/search-listings?query=')), paths.join(' '));
  assert.ok(!paths.some((p) => p.startsWith('/api/2.1/marketplace-consumer/listings')), paths.join(' '));
});
