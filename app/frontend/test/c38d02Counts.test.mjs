// d02_2: one value count on the Review header, a Match run waiting for Accept, the Overview document list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runCountsOf, matchWaiting } from '../src/lib/runCounts.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const page = read('../src/pages/ResultsPage.jsx');
const overview = read('../src/components/results/ResultsOverview.jsx');

test('C36-W7-01: the header Value calculated count equals the reviewed plus provisional count of the same list', () => {
  const list = Array.from({ length: 19 }, (_, i) => ({ id: `U${i}` }));
  const status = (uc) => { const n = Number(uc.id.slice(1)); return n < 13 ? 'calculated' : n < 16 ? 'estimated' : 'none'; };
  const counts = runCountsOf(list, { valued: (uc) => ['calculated', 'estimated', 'measured'].includes(status(uc)) });
  assert.equal(counts.valued, 16);
  assert.equal(counts.useCases, 19);
  assert.match(page, /\['Value calculated', `\$\{qualityBarCounts\.valued\} of /);
  assert.doesNotMatch(page, /runCalculated/);
});

test('C36-W8-02: an un-accepted Match run header shows its 5 typed use cases as waiting for Accept', () => {
  const inputs = [1, 2, 3, 4, 5].map((n) => ({ input_no: n }));
  assert.equal(matchWaiting({ state: 'done', inputs, accepted: [] }), 5);
  assert.equal(matchWaiting({ state: 'done', inputs, accepted: [{ verdict: 'match' }] }), null);
  assert.equal(matchWaiting({ state: 'none' }), null);
  assert.equal(matchWaiting(null), null);
  assert.match(page, /waiting for Accept/);
});

test('RC7W-W3-06: Overview lists each made document with its type and date', () => {
  const row = overview.slice(overview.indexOf('data-doc-use-case'));
  assert.match(row, /data-doc-file-type/);
  assert.match(row, /data-doc-file-date/);
});
