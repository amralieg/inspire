// c32_wiz2 (RC7W-W1a-09): the wizard leaves out the tables the person cannot read before Review, so Start never sends them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { leftOutText, splitReadable, withoutTables } from '../src/lib/readableTables.js';

// A fake run check: refuses with the readable names it may show (`shown`) and a count of the others it hides, as the backend refusal does.
const fakeCheck = (cannot, { show = Infinity } = {}) => async (names) => {
  const lost = names.filter((n) => cannot.includes(n));
  if (!lost.length) return { ok: true };
  return { ok: false, unreadable: lost.slice(0, show), hidden: Math.max(0, lost.length - show) };
};
const ALL = Array.from({ length: 12 }, (_, i) => `c.s.t${i}`);

test('RC7W-W1a-09: the tables the refusal names are left out and the rest are kept', async () => {
  const got = await splitReadable(ALL, fakeCheck(['c.s.t3', 'c.s.t9']));
  assert.deepEqual(got.left.sort(), ['c.s.t3', 'c.s.t9']);
  assert.deepEqual(got.kept, ALL.filter((n) => n !== 'c.s.t3' && n !== 'c.s.t9'));
});

test('RC7W-W1a-09: tables the refusal only counts (hidden names) are still found and left out', async () => {
  const cannot = ['c.s.t0', 'c.s.t5', 'c.s.t11'];
  const got = await splitReadable(ALL, fakeCheck(cannot, { show: 0 }));
  assert.deepEqual(got.left.sort(), [...cannot].sort());
  assert.equal(got.kept.length, 9);
});

test('RC7W-W1a-09: a refusal that is not about reading (no names, no hidden count) leaves every table in', async () => {
  const got = await splitReadable(ALL, async () => ({ ok: false, unreadable: [], hidden: 0 }));
  assert.deepEqual(got.kept, ALL);
  assert.deepEqual(got.left, []);
});

test('RC7W-W1a-09: left-out tables leave domains, hubs and tables, so no run holds one', () => {
  const input = { domains: [{ name: 'A', tables: ['c.s.a', 'c.s.b'] }, { name: 'B', subdomains: [{ name: 'B1', tables: ['c.s.c', 'c.s.b'] }] }], hubs: ['c.s.b', 'c.s.h'], tables: ['c.s.a', 'c.s.b', 'c.s.c'], links: [{ from: 'c.s.a', to: 'c.s.b' }] };
  const out = withoutTables(input, ['C.S.B']);
  assert.deepEqual(out.domains[0].tables, ['c.s.a']);
  assert.deepEqual(out.domains[1].subdomains[0].tables, ['c.s.c']);
  assert.deepEqual(out.hubs, ['c.s.h']);
  assert.deepEqual(out.tables, ['c.s.a', 'c.s.c']);
  assert.deepEqual(out.links, []);
});

test('RC7W-W1a-09: Review says plainly how many tables were left out', () => {
  assert.equal(leftOutText(29), '29 tables left out: you cannot read them');
  assert.equal(leftOutText(1), '1 table left out: you cannot read it');
});

test('RC7W-W1a-09: the Review step checks reads before it plans and shows the expandable list', () => {
  const src = fs.readFileSync(new URL('../src/components/startWizard/RunsPlanStep.jsx', import.meta.url), 'utf8');
  assert.match(src, /splitReadable/);
  assert.match(src, /withoutTables/);
  assert.match(src, /leftOutText/);
  assert.match(src, /data-unreadable-left-out/);
});

test('RC7W-W6-01: the Starting dialog closes when the Build page reports the queued build, not when the answer lands', () => {
  const src = fs.readFileSync(new URL('../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /subscribeStartingBuild\(\(\) => \{ if \(submitted\.current && !startingBuild\(\)\) onClose\(\); \}\)/);
});
