const test = require('node:test');
const assert = require('node:assert/strict');
const { lakebaseCatalogOf } = require('../lib/appShell');
const { makeApp, listen } = require('./support/implementApp');

const CATALOG = lakebaseCatalogOf();
const UC = '/api/2.1/unity-catalog';
const DENIED = [{ error_code: 'PERMISSION_DENIED', message: 'only an admin may read this' }, 403];

async function asNonAdmin(query, responses, fn) {
  const made = makeApp({ forwardedToken: 'person-tok', forwardedEmail: 'nonadmin@example.com',
    responses: { 'GET /api/2.0/postgres/projects': [{ projects: [] }, 200], ...responses } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/lakebase${query}`);
    await fn(resp.status, await resp.json(), made);
  } finally {
    await srv.close();
  }
}

test('REQ-1283: a non-admin who holds ALL PRIVILEGES gets 200 available from the Lakebase offer, never 403 or Permission Required', async () => {
  await asNonAdmin('', {}, (status, data) => {
    assert.equal(status, 200);
    assert.equal(data.state, 'available');
    assert.equal(data.permissions, undefined);
  });
});

test('REQ-1283: with the catalog check, admin-only reads that answer 403 for a non-admin never turn the offer into a 403', async () => {
  await asNonAdmin('?catalog_check=1', {
    [`GET ${UC}/catalogs/${CATALOG}`]: [{ name: CATALOG }, 200],
    'GET /api/2.0/preview/scim/v2/Me': DENIED,
    [`GET ${UC}/current-metastore-assignment`]: DENIED,
  }, (status, data) => {
    assert.equal(status, 200);
    assert.equal(data.state, 'available');
    assert.equal(data.permissions, undefined);
  });
});

test('REQ-1283: a granted non-admin gets 200 with tables and catalog_check together when the scope is refused and admin reads answer 403', async () => {
  const made = makeApp({ forwardedToken: 'person-tok', forwardedEmail: 'nonadmin@example.com', spacesOk: true,
    readableTables: { tok: ['main.s.orders'], 'person-tok': ['main.s.orders'] }, tableScopeRefused: true,
    responses: { 'GET /api/2.0/postgres/projects': [{ projects: [] }, 200], [`GET ${UC}/catalogs/${CATALOG}`]: [{ name: CATALOG }, 200],
      'GET /api/2.0/preview/scim/v2/Me': DENIED, [`GET ${UC}/current-metastore-assignment`]: DENIED } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/lakebase?catalog_check=1&tables=${encodeURIComponent('main.s.orders')}`);
    const data = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(data));
    assert.equal(data.state, 'available');
    assert.equal(data.permissions, undefined);
  } finally {
    await srv.close();
  }
});
