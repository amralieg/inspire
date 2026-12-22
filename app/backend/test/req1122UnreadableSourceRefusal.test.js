// REQ-1122: a source the App cannot read is refused before the build starts (the walk user lacking a read grant must see the refusal, not a build).
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=main.inspire.churn_out';
const SOURCE = 'main.s.orders';
const DENIED = "[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table 'main.s.orders'.";

async function preflightOf(app) {
  const srv = await listen(app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    return await resp.json();
  } finally {
    await srv.close();
  }
}

// The row's contract: the preflight stops the build and says the source check failed.
const assertRefused = (data) => {
  assert.equal(data.ok, false, 'the build must stop before it starts');
  assert.equal(data.checks.sources.ok, false, 'the sources check must fail');
};

const realApp = (extra) => makeApp({
  useCase: { id: 'N01-U01', use_case: 'Assess assets', primary_table: SOURCE, tables_involved: SOURCE },
  tokenKind: 'app',
  ...extra,
}).app;

test('REQ-1122 must-keep: the real preflight refuses a source the App cannot read', async () => {
  assertRefused(await preflightOf(realApp({ probeErrors: { '`main`.`s`.`orders`': DENIED } })));
});

test('REQ-1122 must-keep: the real preflight lets a readable source through', async () => {
  const data = await preflightOf(realApp({}));
  assert.equal(data.checks.sources.ok, true);
});

test('REQ-1122 planted must-fail: a stub preflight that never refuses is caught by the same assertion', async () => {
  const stub = express();
  stub.get('/api/inspire/implement/preflight', (_req, res) => res.json({ ok: true, checks: { sources: { ok: true } } }));
  assert.throws(() => assertRefused(null) , /./, 'sanity: a missing body fails');
  const data = await preflightOf(stub);
  assert.throws(() => assertRefused(data), assert.AssertionError);
});
