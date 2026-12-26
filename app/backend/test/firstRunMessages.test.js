// v1.5.3-rc.1 (customer polish): a fresh install is the normal first-run state, not an error, and no message a user reads
// names an internal __inspire_* table. Real errors keep their text.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const USER_FACING = ['server.js', 'implementRoutes.js'].map((f) => path.join(__dirname, '..', f));

function userFacingLines(file) {
  return fs.readFileSync(file, 'utf8').split('\n')
    .filter((line) => /\b(message|error)\s*:/.test(line) || /new Error\(/.test(line));
}

test('no message or error a user reads names an internal __inspire_* table', () => {
  for (const file of USER_FACING) {
    const leaking = userFacingLines(file).filter((line) => /__inspire_/.test(line));
    assert.deepEqual(leaking, [], `${path.basename(file)} shows an internal table name`);
  }
});

// REQ-139 (sibling sites): the missing-table answers of the session, steps, step-results and usecases reads carry no "table not found / not yet created" text.
test('REQ-139: no missing-table answer of a read carries table-not-found or not-yet-created text', () => {
  const leaking = userFacingLines(USER_FACING[0]).filter((line) => /(?:table not found|table not yet created|getting ready)/i.test(line) && /message\s*:/.test(line));
  assert.deepEqual(leaking, []);
});

test('the first-run states are not errors, and the empty session list says so plainly', () => {
  const server = fs.readFileSync(USER_FACING[0], 'utf8');
  assert.doesNotMatch(server, /Session table not found/);
  assert.doesNotMatch(server, /Run Inspire once/);
  assert.match(server, /first_run: true/);
});

// REQ-139 (runs the routes, not a grep): on a fresh install the Inspire schema has no tables yet. Every home-page read answers
// 200 with the empty first-run state, and nothing the browser receives names an internal table or asks to "run Inspire once".
test('REQ-139: on a fresh install the home-page reads answer the empty first-run state, never a missing-table error', async (t) => {
  const S = require('./support/serverApp');
  t.after(() => S.stopServer());
  await S.startServer();
  S.reset({});
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    let body = {};
    try { body = typeof opts.body === 'string' ? JSON.parse(opts.body) : {}; } catch { body = {}; }
    const sql = String(body.statement || '');
    if (new URL(String(url)).pathname === '/api/2.0/sql/statements' && /__inspire_/.test(sql)) {
      const failed = { statement_id: 's1', status: { state: 'FAILED', error: { message: `[TABLE_OR_VIEW_NOT_FOUND] The table or view \`${S.APP_DB.replace('.', '`.`')}\`.\`__inspire_session\` cannot be found.` } } };
      return { ok: true, status: 200, headers: new Map([['content-type', 'application/json']]), json: async () => failed, text: async () => JSON.stringify(failed) };
    }
    return base(url, opts);
  };
  t.after(() => { global.fetch = base; });
  const q = `inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`;
  const sessions = await S.request('GET', `/api/inspire/sessions?${q}`, {});
  assert.equal(sessions.status, 200, sessions.text.slice(0, 300));
  assert.deepEqual(sessions.data.sessions, []);
  assert.equal(sessions.data.first_run, true);
  const results = await S.request('GET', `/api/inspire/results?${q}`, {});
  assert.equal(results.status, 200, results.text.slice(0, 300));
  assert.equal(results.data.first_run, true);
  // The use-case list read of the same missing tables answers the same plain empty state: no "table not found" text.
  const siblings = [await S.request('GET', `/api/inspire/usecases?${q}&all_sessions=1`, {})];
  for (const got of [sessions, results, ...siblings]) {
    assert.equal(got.status, 200, got.text.slice(0, 300));
    assert.doesNotMatch(got.text, /__inspire_|not found|cannot be found|not yet created|table|Run Inspire once/i, 'no internal table name or missing-table text reaches the browser');
  }
});

// REQ-139 (must-exclude): only a missing table is the first-run state. A real failure of the same read (no permission) is not painted as an empty
// fresh install: the answer is never first_run and the person's error text still reaches the browser.
test('REQ-139: a real read failure on the session table is not shown as the first-run state', async (t) => {
  const S = require('./support/serverApp');
  t.after(() => S.stopServer());
  await S.startServer();
  S.reset({});
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    let body = {};
    try { body = typeof opts.body === 'string' ? JSON.parse(opts.body) : {}; } catch { body = {}; }
    const sql = String(body.statement || '');
    if (new URL(String(url)).pathname === '/api/2.0/sql/statements' && /__inspire_/.test(sql)) {
      const failed = { statement_id: 's2', status: { state: 'FAILED', error: { message: '[INSUFFICIENT_PERMISSIONS] User does not have SELECT on the session list.' } } };
      return { ok: true, status: 200, headers: new Map([['content-type', 'application/json']]), json: async () => failed, text: async () => JSON.stringify(failed) };
    }
    return base(url, opts);
  };
  t.after(() => { global.fetch = base; });
  const q = `inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`;
  const results = await S.request('GET', `/api/inspire/results?${q}`, {});
  assert.notEqual(results.data && results.data.first_run, true, `a permission failure is not the first-run state: ${results.text.slice(0, 300)}`);
  const sessions = await S.request('GET', `/api/inspire/sessions?${q}`, {});
  assert.notEqual(sessions.data && sessions.data.first_run, true, `a permission failure is not the first-run state: ${sessions.text.slice(0, 300)}`);
});
