// REQ-AUD-01 (D-C49-04): the default results list is a value shortlist of at most 20; every use case stays reachable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { valueShortlist, orderByShownValue } from '../src/lib/valueShortlist.js';

const idOf = (uc) => uc.id;
const ucs = (n) => Array.from({ length: n }, (_, i) => ({ id: `U${i + 1}`, inspire_score: String(i % 10) }));
const saved = (amount) => ({ answers: { shape: 2, calculated: true }, yearly: { total: { unit: 'USD', amount }, calculated: true } });
const estimate = (amount) => ({ answers: { shape: 2 }, yearly: { total: { unit: 'USD', amount }, calculated: false } });
const ids = (r) => r.shortlist.map((e) => e.uc.id);

test('30 use cases, 5 calculated and 3 estimated: calculated first by value, the fill flagged and by score, at most 20', () => {
  const list = ucs(30);
  const byId = { U3: saved(300000), U9: saved(9000000), U20: saved(2000000), U25: saved(500000), U30: saved(700000), U4: estimate(99000000), U5: estimate(98000000), U6: estimate(97000000) };
  const r = valueShortlist(list, byId, idOf);
  assert.equal(r.total, 30);
  assert.equal(r.shortlist.length, 20);
  assert.deepEqual(ids(r).slice(0, 5), ['U9', 'U20', 'U30', 'U25', 'U3']);
  assert.ok(r.shortlist.slice(0, 5).every((e) => !e.notYetCalculated));
  assert.ok(r.shortlist.slice(5).every((e) => e.notYetCalculated));
  const fillScores = r.shortlist.slice(5).map((e) => Number(e.uc.inspire_score));
  assert.deepEqual(fillScores, [...fillScores].sort((a, b) => b - a));
  assert.ok(!ids(r).includes('U4') || r.shortlist[ids(r).indexOf('U4')].notYetCalculated, 'an estimate is never shown as calculated');
});

test('25 calculated: the top 20 by value, none flagged', () => {
  const list = ucs(25);
  const byId = Object.fromEntries(list.map((u, i) => [u.id, saved(100000 * (i + 1))]));
  const r = valueShortlist(list, byId, idOf);
  assert.equal(r.shortlist.length, 20);
  assert.deepEqual(ids(r), list.slice(5).reverse().map((u) => u.id));
  assert.ok(r.shortlist.every((e) => !e.notYetCalculated));
});

test('0 calculated: the top 20 by score, all flagged; all 30 are still in the full list', () => {
  const list = ucs(30);
  const r = valueShortlist(list, {}, idOf);
  assert.equal(r.shortlist.length, 20);
  assert.ok(r.shortlist.every((e) => e.notYetCalculated));
  assert.equal(Math.min(...r.shortlist.map((e) => Number(e.uc.inspire_score))), 3);
  assert.equal(r.total, list.length);
  assert.equal(valueShortlist(ucs(12), {}, idOf).shortlist.length, 12);
});

test('REQ-595a: rows are ordered by the value the column shows, rows with none keep the shortlist order after them', () => {
  const entries = ['A', 'B', 'C', 'D', 'E'].map((id) => ({ uc: { id } }));
  const shown = { A: 57300, B: 60000, C: null, D: 6100000, E: null };
  assert.deepEqual(orderByShownValue(entries, (uc) => shown[uc.id]).map((e) => e.uc.id), ['D', 'B', 'A', 'C', 'E']);
});
