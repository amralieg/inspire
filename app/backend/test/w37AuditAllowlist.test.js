// REQ-806 W37 SE-6: dated allow-list; allow-listed advisory passes, new one fails, expired entry fails.
const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../../scripts/audit-gate.mjs');
const adv = (id, name) => ({ name, title: 't', url: `https://github.com/advisories/${id}` });
const report = (v) => JSON.stringify({ vulnerabilities: v, metadata: { vulnerabilities: {} } });
const entry = (id, package_, revisitBy = '2027-03-06') => ({ id, package: package_, reason: 'r', added: '2026-12-06', revisitBy });
const NOW = new Date('2026-12-07T00:00:00Z');
const run = (rep, allow, now = NOW) => import('../../scripts/audit-gate.mjs').then(({ gate }) => gate(['a'], 'high', () => rep, allow, now));

test('SE-6: an allow-listed advisory (and its transitive dependent) passes (must-keep)', async () => {
  const rep = report({ 'image-size': { severity: 'high', via: [adv('GHSA-1', 'image-size')] }, pptxgenjs: { severity: 'high', via: ['image-size'] } });
  assert.equal((await run(rep, [entry('GHSA-1', 'image-size')])).ok, true);
});

test('SE-6: a new advisory not on the list fails (must-exclude)', async () => {
  const rep = report({ 'image-size': { severity: 'high', via: [adv('GHSA-1', 'image-size'), adv('GHSA-NEW', 'image-size')] } });
  const out = await run(rep, [entry('GHSA-1', 'image-size')]);
  assert.equal(out.ok, false);
  assert.equal(out.results[0].blocking[0].name, 'image-size');
});

test('SE-6: an expired entry fails the gate (must-exclude)', async () => {
  const rep = report({ 'image-size': { severity: 'high', via: [adv('GHSA-1', 'image-size')] } });
  const out = await run(rep, [entry('GHSA-1', 'image-size', '2026-12-01')]);
  assert.equal(out.ok, false);
  assert.equal(out.expired.length, 1);
});

test('SE-6: the shipped list covers the five known advisories, 90 days out, and the real gate loads it', async () => {
  const { loadAllow } = await load();
  const ids = loadAllow().map((e) => e.id).sort();
  assert.equal(ids.length, 5);
  for (const e of loadAllow()) { assert.ok(e.reason && e.package); assert.equal((Date.parse(e.revisitBy) - Date.parse(e.added)) / 864e5, 90); }
});
