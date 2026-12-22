// D-SL-9A (REQ-417): Permission Required lists only the grants the App lacks; the full set only when the access check itself failed.
// Runs the real createSourceAccess; the planted must-fail is a temp copy of that module that ignores the App's held grants.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const REAL = require.resolve('../lib/sourceAccess');

const TABLE = 'cat_a.sch_b.tbl_c';
const PERSON = 'person-tok';
const APP = 'app-tok';
const APP_ID = '00000000-0000-4000-8000-0000000000aa';
const OWNER = ['data-owner', 'example.com'].join('@');
const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body) });
const held = (level, privilege) => ({ level, privilege, principal: APP_ID, mine: true, me: APP_ID });
const OWNERS = ['catalog', 'schema', 'table'].map((level) => ({ level, privilege: 'OWNER', principal: OWNER, mine: false, me: APP_ID }));
const ALL = (name) => ['USE CATALOG', 'USE SCHEMA', 'SELECT', 'READ METADATA'].map((p) => `GRANT ${p} ON ${name}`);

function mutantModule() {
  const src = fs.readFileSync(REAL, 'utf8');
  const marker = 'const rows = await Promise.all(shareable.map((t) => grantRowsOf(';
  assert.ok(src.includes(marker), 'the real module still reads the grant rows');
  const planted = src.replace(marker, 'const rows = await Promise.all(shareable.map((t) => Promise.resolve([]) && (() => [])(').replace(/require\('\.\//g, `require('${path.dirname(REAL)}/`);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dsl9a-')), 'sourceAccess.js');
  fs.writeFileSync(file, planted);
  return require(file);
}

function harness(module, { appRows, denySelect = false, rowsFail = false }) {
  const executeSql = async (host, token, wh, sql) => {
    if (/information_schema\.catalog_privileges/.test(sql)) {
      if (rowsFail) throw new Error('information_schema unavailable');
      return token === APP ? appRows : [];
    }
    if (denySelect) throw new Error(`PERMISSION_DENIED: User does not have SELECT on Table '${TABLE}'.`);
    return [];
  };
  const dbFetch = async (host, token, p) => {
    if (p.endsWith('/Me')) return reply(200, token === APP ? { applicationId: APP_ID, displayName: 'inspire app' } : { userName: 'person@example.com' });
    if (p.includes('/policies/table/')) return reply(200, { policies: [] });
    throw new Error(`unexpected ${p}`);
  };
  const SA = module.createSourceAccess({ executeSql, sqlResultToObjects: (r) => r, dbFetch, appToken: async () => APP, logger: { warn() {} } });
  const req = { dbHost: 'https://ws.example', dbToken: PERSON, dbTokenKind: 'request', headers: { 'x-forwarded-access-token': PERSON } };
  return SA.sourceAccess(req, 'wh1', [TABLE]);
}

const names = (offer) => offer.grants.map((g) => g.replace(/ ON .*/, '').replace('GRANT ', ''));

test('D-SL-9A: the App holds USE CATALOG and USE SCHEMA, lacks SELECT: the dialog names SELECT only', async () => {
  const out = await harness(require(REAL), { appRows: [...OWNERS, held('catalog', 'USE_CATALOG'), held('schema', 'USE_SCHEMA'), held('table', 'READ_METADATA')], denySelect: true });
  assert.deepEqual(names(out.app_unreadable), ['SELECT'], out.app_unreadable.grants.join(' | '));
});

test('D-SL-9A: when the access check itself failed, the full set of source needs is listed', async () => {
  const out = await harness(require(REAL), { appRows: [], denySelect: true, rowsFail: true });
  assert.deepEqual(names(out.app_unreadable).sort(), ['READ METADATA', 'SELECT', 'USE CATALOG', 'USE SCHEMA']);
});

test('D-SL-9A must-fail: a copy of the module that ignores the grants the App holds lists the full set, so the lacking-only check catches it', async () => {
  const rows = [...OWNERS, held('catalog', 'USE_CATALOG'), held('schema', 'USE_SCHEMA'), held('table', 'READ_METADATA')];
  const real = await harness(require(REAL), { appRows: rows, denySelect: true });
  const planted = await harness(mutantModule(), { appRows: rows, denySelect: true });
  assert.equal(names(real.app_unreadable).length, 1);
  assert.ok(names(planted.app_unreadable).length > 1, `planted copy lists ${names(planted.app_unreadable)}`);
});
