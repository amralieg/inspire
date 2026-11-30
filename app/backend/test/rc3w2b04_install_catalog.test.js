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
