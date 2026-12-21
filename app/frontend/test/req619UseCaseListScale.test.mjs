import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUseCaseList } from '../src/lib/useCaseList.js';

// REQ-619: a run with 500+ use cases must still build its list. The merge of the results with the tracking rows is one pass (a lookup per use case),
// so 24,000 use cases take well under a second; a per-use-case scan of the rows (n squared) would take many seconds and fail this bound.
const N = 24000;
const DOMAINS = 20;
const rows = Array.from({ length: N }, (_, i) => ({ id: `N${i}`, No: `N${i}`, Name: `Case ${i}`, 'Business Domain': `D${i % DOMAINS}`, priority_score: (i % 7) + 1, notebook_path: `/nb/${i}` }));
const results = { domains: Array.from({ length: DOMAINS }, (_, d) => ({ domain_name: `D${d}`, use_cases: rows.filter((_, i) => i % DOMAINS === d).map((r) => ({ No: r.No, Name: r.Name, Statement: 'statement' })) })) };

test('REQ-619: 24,000 use cases build one list in under a second, every one with its tracking row overlaid', () => {
  const started = performance.now();
  const list = buildUseCaseList(results, rows);
  const took = performance.now() - started;
  assert.ok(took < 1000, `building ${N} use cases took ${Math.round(took)} ms`);
  assert.equal(list.length, N);
  const byNo = new Map(list.map((uc) => [uc.No, uc]));
  for (const i of [0, 1, 599, 600, N - 1]) {
    const uc = byNo.get(`N${i}`);
    assert.equal(uc.notebook_path, `/nb/${i}`);
    assert.equal(Number(uc.priority_score), (i % 7) + 1);
    assert.equal(uc._domain, `D${i % DOMAINS}`);
  }
});

test('REQ-619: a use case with no tracking row stays in the list, unchanged', () => {
  const list = buildUseCaseList(results, rows.slice(0, N - 1));
  assert.equal(list.length, N);
  const last = list.find((uc) => uc.No === `N${N - 1}`);
  assert.equal(last.notebook_path, undefined);
});
