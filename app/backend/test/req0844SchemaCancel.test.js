const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('./support/serverApp');

const REAL = require.resolve('../server');
const BROKEN = path.join(path.dirname(REAL), 'server.req0844broken.tmp.js');
const PERSON = 'picker@example.com';
const cancelled = () => S.state.calls.some((c) => c.method === 'POST' && c.path === '/api/2.0/sql/statements/cold1/cancel');

const coldWarehouse = () => S.reset({ ucSchemas: { inspire_kinds_rc7: ['a', 'b'] },
  respond: (u, method) => {
    if (u.pathname === '/api/2.0/sql/statements' && method === 'POST') return { data: { statement_id: 'cold1', status: { state: 'RUNNING' } } };
    if (u.pathname === '/api/2.0/sql/statements/cold1' && method === 'GET') return { data: { statement_id: 'cold1', status: { state: 'RUNNING' } } };
    if (u.pathname === '/api/2.0/sql/statements/cold1/cancel') return { data: {} };
    return null;
  } });

async function expandAndWatch(waitMs) {
  process.env.INSPIRE_PICKER_BUDGET_MS = '500';
  coldWarehouse();
  const got = await S.request('GET', '/api/catalogs/inspire_kinds_rc7/schemas?warehouse_id=wh1', { person: PERSON });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  const until = Date.now() + waitMs;
  while (Date.now() < until && !cancelled()) await new Promise((r) => setTimeout(r, 100));
  return cancelled();
}

test.after(async () => { await S.stopServer(); fs.rmSync(BROKEN, { force: true }); delete process.env.INSPIRE_PICKER_BUDGET_MS; });

test('REQ-0844 planted must-fail: a server whose picker budget never aborts leaves the SHOW SCHEMAS running (the check catches it)', async () => {
  const src = fs.readFileSync(REAL, 'utf8');
  assert.ok(src.includes('stop.abort();'), 'the real server aborts the statement');
  fs.writeFileSync(BROKEN, src.replace('stop.abort();', ''));
  await S.startServer();
  await S.stopServer();
  delete require.cache[REAL];
  const loaded = require(BROKEN);
  require.cache[REAL] = require.cache[BROKEN];
  assert.equal(require('../server'), loaded);
  assert.equal(await expandAndWatch(3000), false, 'the broken copy never cancels, so the check sees no cancel');
  await S.stopServer();
  delete require.cache[REAL];
  delete require.cache[BROKEN];
});

test('REQ-0844 must-keep: the real server cancels the SHOW SCHEMAS the picker stopped waiting for', async () => {
  assert.equal(await expandAndWatch(8000), true);
});
