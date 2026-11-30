// RC3-W2b-04: the install catalog is granted to the App at schema level (USE CATALOG on the catalog, USE SCHEMA and SELECT on its schema),
// so a catalog-level read of the App's privileges must not call it unreadable: the schema rows carry the verdict.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spGrantedCatalogs } = require('../lib/spCatalogs');

const HELD = { inst: ['USE CATALOG', 'CREATE SCHEMA'], none: [], full: ['USE CATALOG', 'USE SCHEMA', 'SELECT'] };
const dbFetch = async (host, token, url) => {
  if (url.includes('/catalogs?')) return { ok: true, text: async () => JSON.stringify({ catalogs: Object.keys(HELD).map((name) => ({ name })) }) };
  const name = decodeURIComponent(url.split('/effective-permissions/catalog/')[1].split('?')[0]);
  return { ok: true, text: async () => JSON.stringify({ privilege_assignments: [{ principal: 'sp', privileges: HELD[name].map((privilege) => ({ privilege })) }] }) };
};

test('RC3-W2b-04: a catalog with USE CATALOG only (schema-level grants) is not marked unreadable; one with nothing is', async () => {
  const listed = { items: Object.keys(HELD).map((name) => ({ name })), truncated: false };
  const { names } = await spGrantedCatalogs(dbFetch, 'h', 't', 'sp', listed);
  assert.equal(names.get('full').inspireReadable, true);
  assert.notEqual(names.get('inst').inspireReadable, false, 'the install catalog reads as unreadable');
  assert.equal(names.get('none').inspireReadable, false);
});

// RC6-WIZ-02: one effective-permissions read per catalog, never hundreds at once (a workspace with ~250 catalogs answered 429 and the
// retry back-off made the Data step wait ~24 s).
test('RC6-WIZ-02: the per-catalog grant reads run at most 16 at once, and every catalog is still read', async () => {
  let live = 0;
  let peak = 0;
  let reads = 0;
  const slow = async () => {
    live += 1; reads += 1; peak = Math.max(peak, live);
    await new Promise((done) => setTimeout(done, 2));
    live -= 1;
    return { ok: true, text: async () => JSON.stringify({ privilege_assignments: [] }) };
  };
  const items = Array.from({ length: 80 }, (_, i) => ({ name: `c${i}` }));
  const { names } = await spGrantedCatalogs(slow, 'h', 't', 'sp', { items, truncated: false });
  assert.equal(names.size, 80);
  assert.equal(reads, 80);
  assert.ok(peak <= 16, `${peak} grant reads in flight at once`);
});
