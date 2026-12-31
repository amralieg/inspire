// REQ-512f (Amr): the Review Docs column sorts by "docs made". Runs the real path: the table row's docs_generated_at flag goes through
// buildUseCaseList, then the page's column comparator (docsMadeCompare) orders the rows. Fail-first: before this change the comparator was
// inline in ResultsPage and not importable, so this file could not load it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUseCaseList } from '../src/lib/useCaseList.js';
import { docsMadeCompare, compareNullsLast, sortedColumn } from '../src/lib/reviewFigures.js';

const table = (no, made) => ({ id: no, No: no, session_id: 1, use_case: `Case ${no}`, Name: `Case ${no}`, 'Business Domain': 'D', business_domain: 'D', docs_generated_at: made });
const results = { domains: [{ domain_name: 'D', use_cases: ['N1', 'N2', 'N3'].map((No) => ({ No, Name: `Case ${No}`, Statement: 's' })) }] };
const rows = () => buildUseCaseList(results, [table('N1', null), table('N2', '2026-11-22T10:00:00Z'), table('N3', '2026-11-20T10:00:00Z')]);
const idsOf = (list) => list.map((r) => r.No);

// The contract, applied to any comparator: docs-made rows first (oldest first), no-docs rows last, second click reverses.
function assertDocsSort(compare) {
  const list = rows();
  assert.deepEqual(idsOf(sortedColumn(list, compare, 'asc')), ['N3', 'N2', 'N1'], 'first click: docs first, no docs last');
  assert.deepEqual(idsOf(sortedColumn(list, compare, 'desc')), ['N1', 'N2', 'N3'], 'second click reverses');
}

test('must-keep: the page comparator sorts the built list by docs made, and the second click reverses', () => {
  assert.equal(rows().filter((r) => r.docs_generated_at).length, 2, 'the backend flag reaches the rows');
  assertDocsSort(docsMadeCompare);
});

test('must-fail: planted bad comparators are caught (no-docs first; flag ignored)', () => {
  assert.throws(() => assertDocsSort((a, b) => compareNullsLast(a.docs_generated_at || null, b.docs_generated_at || null, -1)));
  assert.throws(() => assertDocsSort((a, b) => 0));
});

test('must-keep: ResultsPage wires the Docs column to docsMadeCompare', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../src/pages/ResultsPage.jsx', import.meta.url), 'utf8'), /docs: docsMadeCompare,/);
});
