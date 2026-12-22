// REQ-658 static guard on the real source (no browser, no server). Each guard is a function of the source text; the
// must-keep case runs it on the real file, the must-fail case runs it on a planted mutation and requires it to reject.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const page = read('pages/ResultsPage.jsx');

// REQ-658: no sort tiles above the use cases, the rest of the filters under Advanced (no More filters button), sortable headers carry a marker.
const useCasesOk = (pg) => !/role="radiogroup"[^>]*Sort|aria-label="Sort"|data-sort-tile/.test(pg) && /<Filter size=\{14\} \/>Advanced/.test(pg)
  && !/<Filter size=\{14\} \/>More filters/.test(pg) && /data-sort-head=\{key\}[\s\S]{0,400}data-sort-marker/.test(pg);

test('REQ-658 must-keep: the real Use cases tab has no sort tiles, an Advanced fold and a marker on sortable headers', () => {
  assert.ok(useCasesOk(page));
});
test('REQ-658 must-fail: planted sort tiles, a More filters button, or a header without a marker is rejected', () => {
  assert.ok(!useCasesOk(`${page}\n<div role="radiogroup" aria-label="Sort"></div>`));
  assert.ok(!useCasesOk(page.replace('<Filter size={14} />Advanced', '<Filter size={14} />More filters')));
  assert.ok(!useCasesOk(page.replaceAll('data-sort-marker', 'data-x')));
});
