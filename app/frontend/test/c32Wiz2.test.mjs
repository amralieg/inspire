// c32_wiz2 (RC7W-W1a-09): the wizard leaves out the tables the person cannot read before Review, so Start never sends them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { leftOutText, splitReadable, withoutTables } from '../src/lib/readableTables.js';

// A fake run check: refuses with every readable-name it cannot read, as the backend's unreadable_all does.
const fakeCheck = (cannot) => async (names) => {
  const lost = names.filter((n) => cannot.includes(n));
  return lost.length ? { ok: false, unreadable: lost } : { ok: true };
};
const ALL = Array.from({ length: 12 }, (_, i) => `c.s.t${i}`);

test('RC7W-W1a-09: the tables the refusal names are left out and the rest are kept', async () => {
  const got = await splitReadable(ALL, fakeCheck(['c.s.t3', 'c.s.t9']));
  assert.deepEqual(got.left.sort(), ['c.s.t3', 'c.s.t9']);
  assert.deepEqual(got.kept, ALL.filter((n) => n !== 'c.s.t3' && n !== 'c.s.t9'));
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

test('RC7W-W1b-09: one check call names all 179 unreadable tables', async () => {
  const names = Array.from({ length: 200 }, (_, i) => `c.s.t${i}`);
  const cannot = names.slice(0, 179);
  let calls = 0;
  const got = await splitReadable(names, async (list) => { calls += 1; const lost = list.filter((n) => cannot.includes(n)); return lost.length ? { ok: false, unreadable: lost } : { ok: true }; });
  assert.equal(calls, 1);
  assert.equal(got.left.length, 179);
  assert.equal(got.kept.length, 21);
});

test('RC7W-W1a-09: a failed check with no names and no count is an error, never "all readable"', async () => {
  const got = await splitReadable(ALL, async () => ({ ok: false }));
  assert.ok(got.error, 'an error is reported');
  assert.deepEqual(got.kept, []);
  assert.deepEqual(got.left, []);
});

test('RC7W-W1a-09: a plan held by a failed read check is not startable', async () => {
  const { planStartable } = await import('../src/lib/startWizard.js');
  assert.equal(planStartable({ runs: [{ selected: true }], held: 'go/inspire could not check which tables you can read.' }), false);
  assert.equal(planStartable({ runs: [{ selected: true }], held: '' }), true);
});
