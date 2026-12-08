// REQ-803 F2: the run check over 200 tables against a workspace that answers 429 to a burst of effective-permissions reads. The write guard
// reads those one securable at a time with a bounded number in flight, so no read is throttled, and each reader probes each table once.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

const tables = Array.from({ length: 200 }, (_v, i) => `main.s.t${i}`);
const path = (c) => new URL(`http://x${c.path}`).pathname;

test('REQ-803 F2: POST /api/run/check over 200 tables keeps effective-permissions reads under the workspace burst limit and probes each table once per reader', async () => {
  const started = Date.now();
  const got = await launch({ route: '/api/run/check', tables, scope: 'main.s', effBurst: 8 });
  assert.equal(got.status, 200, got.text);
  assert.ok(Date.now() - started < 30000, `${Date.now() - started} ms`);
  const eff = got.calls.filter((c) => /effective-permissions/.test(c.path));
  assert.equal(got.live.throttled, 0, `${got.live.throttled} of ${eff.length} effective-permissions reads were throttled (peak ${got.live.peak} in flight)`);
  assert.ok(got.live.peak <= 8, `peak ${got.live.peak} effective-permissions reads in flight`);
  assert.ok(eff.length <= 120, `${eff.length} effective-permissions reads`);
  const probes = new Map();
  for (const c of got.calls.filter((x) => path(x) === '/api/2.0/sql/statements' && /LIMIT 0/.test(x.body.statement))) {
    const k = `${c.token}|${c.body.statement}`; probes.set(k, (probes.get(k) || 0) + 1);
  }
  const worst = Math.max(0, ...probes.values());
  if (worst > 1) console.log('F2DIAG', JSON.stringify([...probes].filter(([, n]) => n > 1).slice(0, 3).map(([k, n]) => [k.slice(0, 60), k.length, n])), JSON.stringify(got.calls.filter((x) => /LIMIT 0/.test((x.body || {}).statement || '')).map((x) => [String(x.token).slice(0, 8), x.body.statement.length])));
  assert.equal(worst, 1, `a table probe ran ${worst} times for one reader`);
});
