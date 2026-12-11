// C47-CUJ-C-F03 (REQ-418, REQ-131): the Permission Required offer asks only for what the App lacks.
// Live: the App held USE CATALOG, USE SCHEMA and SELECT on the source, could not read its ABAC policies (no READ METADATA), and the
// dialog asked for USE SCHEMA, SELECT and READ METADATA: the grant facts were read with the person's sign-in, which cannot see the
// App's grants, so every need looked missing.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

const TABLE = 'cat_a.sch_b.tbl_c';
const PERSON = 'person-tok';
const APP = 'app-tok';
const APP_ID = '00000000-0000-4000-8000-0000000000aa';
const OWNER = ['data-owner', 'example.com'].join('@');
const DENIED = JSON.stringify({ error_code: 'PERMISSION_DENIED', message: `Principal '${APP_ID}' does not have READ METADATA on Table '${TABLE}'.` });

const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });

// What system.information_schema shows each reader. The App sees its own grants; this person (no privilege on the App) sees none of them.
const APP_ROWS = [
  { level: 'catalog', privilege: 'OWNER', principal: OWNER, mine: false, me: APP_ID },
  { level: 'schema', privilege: 'OWNER', principal: OWNER, mine: false, me: APP_ID },
  { level: 'table', privilege: 'OWNER', principal: OWNER, mine: false, me: APP_ID },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: APP_ID, mine: true, me: APP_ID },
  { level: 'catalog', privilege: 'BROWSE', principal: APP_ID, mine: true, me: APP_ID },
  { level: 'schema', privilege: 'USE_SCHEMA', principal: APP_ID, mine: true, me: APP_ID },
  { level: 'schema', privilege: 'SELECT', principal: APP_ID, mine: true, me: APP_ID },
];

function harness({ personRows = [], appRows = APP_ROWS, forwarded = true } = {}) {
  const grantReads = [];
  const executeSql = async (host, token, warehouseId, sql) => {
    if (/information_schema\.catalog_privileges/.test(sql)) {
      grantReads.push(token);
      return token === APP ? appRows : personRows;
    }
    return []; // table probes: the App can SELECT
  };
  const dbFetch = async (host, token, path) => {
    if (path.endsWith('/Me')) return reply(200, token === APP ? { applicationId: APP_ID, displayName: 'inspire app' } : { userName: 'person@example.com' });
    if (path.includes('/policies/table/')) return reply(403, DENIED);
    throw new Error(`unexpected ${path}`);
  };
  const SA = createSourceAccess({ executeSql, sqlResultToObjects: (rows) => rows, dbFetch, appToken: async () => APP, logger: { warn() {} } });
  const req = { dbHost: 'https://ws.example', dbToken: PERSON, dbTokenKind: 'request', headers: forwarded ? { 'x-forwarded-access-token': PERSON } : {} };
  return { SA, req, grantReads };
}

// REQ-408: the one missing READ METADATA is asked on the table's schema.
test('C47-CUJ-C-F03: a person who cannot see the App grants is offered only the READ METADATA the App lacks, on its schema', async () => {
  const { SA, req } = harness();
  const out = await SA.sourceAccess(req, 'wh1', [TABLE]);
  assert.ok(out.app_unreadable, 'the denied policy read still refuses (REQ-037, REQ-418)');
  const grants = out.app_unreadable.grants;
  assert.deepEqual(grants, [`GRANT READ METADATA ON SCHEMA \`cat_a\`.\`sch_b\` TO \`${APP_ID}\``], grants.join(' | '));
});

test('C47-CUJ-C-F03: whether the person may grant still comes from the person, never from the App rows', async () => {
  const { SA, req } = harness();
  const out = await SA.sourceAccess(req, 'wh1', [TABLE]);
  assert.equal(out.app_unreadable.can_grant, false, 'the App managing nothing and the person seeing nothing: the owner is asked');
});

test('C47-CUJ-C-F03 must-keep: an App with none of the needs is offered all four', async () => {
  const bare = APP_ROWS.filter((r) => r.privilege === 'OWNER');
  const { SA, req } = harness({ appRows: bare });
  const out = await SA.sourceAccess(req, 'wh1', [TABLE]);
  const privileges = out.app_unreadable.grants.map((g) => g.split(' ON ')[0].replace('GRANT ', ''));
  assert.deepEqual(privileges, ['USE CATALOG', 'USE SCHEMA', 'SELECT', 'READ METADATA']);
});

test('C47-CUJ-C-F03 must-keep: with no person sign-in the App rows alone decide, read once per table', async () => {
  const { SA, req, grantReads } = harness({ forwarded: false });
  const out = await SA.sourceAccess(req, 'wh1', [TABLE]);
  assert.equal(out.app_unreadable.grants.length, 1, out.app_unreadable.grants.join(' | '));
  assert.deepEqual(grantReads, [APP]);
});
