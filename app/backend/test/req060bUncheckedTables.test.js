const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

async function enforceOf(names) {
  const made = makeApp({ forwardedToken: 'person-tok', forwardedEmail: 'person@example.com', readableTables: { tok: names, 'person-tok': names }, spacesOk: true });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/lakebase?tables=${encodeURIComponent(names.join(','))}`);
    return (await resp.json()).enforce;
  } finally {
    await srv.close();
  }
}

test('REQ-060b: a table the per-user check did not read is never counted as enforced, so it reads Delta with the reason', async () => {
  const names = Array.from({ length: 52 }, (_, i) => `main.s.t${i}`);
  const enforce = await enforceOf(names);
  for (const name of names) assert.ok(enforce[name], `${name} has an enforcement answer`);
  const late = enforce['main.s.t51'];
  assert.equal(late.enforced, false);
  assert.match(late.reason, /main\.s\.t51/);
});

test('REQ-060b: a table named without catalog and schema is not silently dropped from the per-user check', async () => {
  const enforce = await enforceOf(['main.s.orders', 'orders']);
  assert.equal(enforce.orders.enforced, false);
  assert.ok(enforce.orders.reason);
});
