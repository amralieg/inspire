// d1s (REQ-587 W6 input): the tables the W4 tree leaves in become draft.tables. Excluded nodes (G2 exclusions) take their children out.
import test from 'node:test';
import assert from 'node:assert/strict';

const tree = { catalogs: [
  { fqn: 'a', level: 'catalog', children: [
    { fqn: 'a.s1', level: 'schema', children: [{ fqn: 'a.s1.t1', level: 'table', comment: 'one', children: [] }, { fqn: 'a.s1.t2', level: 'table', children: [] }] },
    { fqn: 'a.s2', level: 'schema', children: [{ fqn: 'a.s2.t3', level: 'table', children: [] }] },
  ] },
  { fqn: 'b', level: 'catalog', children: [{ fqn: 'b.s', level: 'schema', children: [{ fqn: 'b.s.t4', level: 'table', children: [] }] }] },
] };

test('tablesIn keeps every table when nothing is excluded', async () => {
  const { tablesIn } = await import('../src/lib/startWizard.js');
  assert.equal(typeof tablesIn, 'function', 'tablesIn is exported');
  assert.deepEqual(tablesIn(tree, []).map((t) => t.name), ['a.s1.t1', 'a.s1.t2', 'a.s2.t3', 'b.s.t4']);
  assert.equal(tablesIn(tree, []) [0].comment, 'one');
});

test('tablesIn drops tables under an excluded schema, catalog or the table itself', async () => {
  const { tablesIn } = await import('../src/lib/startWizard.js');
  assert.deepEqual(tablesIn(tree, [{ node: 'a.s1' }]).map((t) => t.name), ['a.s2.t3', 'b.s.t4']);
  assert.deepEqual(tablesIn(tree, [{ node: 'b' }, { node: 'a.s2.t3' }]).map((t) => t.name), ['a.s1.t1', 'a.s1.t2']);
  assert.deepEqual(tablesIn(null, null), []);
});

test('REQ-038: a samples pick shows the CREATE TABLE AS SELECT copy sentence on the pick step, not only later', async () => {
  const { readFileSync } = await import('node:fs');
  const { SAMPLES_NOTICE, inSamples } = await import('../src/lib/startWizard.js');
  assert.match(SAMPLES_NOTICE, /CREATE TABLE \.\.\. AS SELECT/);
  assert.equal(inSamples(['samples.bakehouse.sales_transactions']), true);
  assert.equal(inSamples(['main.sales']), false);
  const src = readFileSync(new URL('../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /step\.id === 'tree' && inSamples\(draft\.chosen\)/);
});
