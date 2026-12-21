// REQ-638: every excluded item shows the reason it was left out; moving one left-out schema moves only that schema; the export keeps the reasons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTree, setNode, exportExclusions } from '../../src/lib/classifyTree.js';

const sch = (cat, name, inn, n) => ({ level: 'schema', name, fqn: `${cat}.${name}`, kind: 'technical', in: inn, reason: inn ? 'Business schema' : 'Technical schema', tables: n,
  children: Array.from({ length: n }, (_, i) => ({ level: 'table', name: `t${i}`, fqn: `${cat}.${name}.t${i}`, in: inn, inherited: !inn, reason: inn ? 'Business table' : 'Schema left out', tables: 1 })) });
const RESULT = { partial: false, catalogs: [
  { level: 'catalog', name: 'c', fqn: 'c', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 6, children: [sch('c', 'keep', true, 2), sch('c', 'logs', false, 2), sch('c', 'tmp', false, 2)] },
] };
const flat = (nodes) => nodes.flatMap((n) => [n, ...flat(n.children)]);

test('REQ-638: every excluded node, at every level, carries a non-empty reason', () => {
  const out = flat(evaluateTree(RESULT, {}).nodes).filter((n) => !n.in);
  assert.ok(out.length >= 6);
  for (const n of out) assert.match(n.reason, /\S/, n.fqn);
});

test('REQ-638: moving one left-out schema in moves only it; the sibling left-out schema stays Excluded and is not emptied', () => {
  const ov = setNode(RESULT, {}, 'c.logs', true);
  const nodes = flat(evaluateTree(RESULT, ov).nodes);
  const by = (f) => nodes.find((n) => n.fqn === f);
  assert.equal(by('c.logs').in, true);
  assert.equal(by('c.logs.t0').in, true, 'its tables go with it');
  assert.equal(by('c.tmp').in, false, 'the sibling stays out');
  assert.equal(by('c.tmp.t1').in, false);
  assert.match(by('c.tmp').reason, /\S/, 'and still says why');
});

test('REQ-638: a person\'s own exclusion is labelled as theirs, and the export carries node, level and reason for each top excluded item', () => {
  const ov = setNode(RESULT, {}, 'c.keep', false);
  assert.equal(flat(evaluateTree(RESULT, ov).nodes).find((n) => n.fqn === 'c.keep').reason, 'Switched out by you');
  const exp = exportExclusions(RESULT, ov);
  assert.deepEqual(exp.map((e) => e.node).sort(), ['c.keep', 'c.logs', 'c.tmp']);
  for (const e of exp) { assert.match(e.reason, /\S/); assert.equal(e.level, 'schema'); }
  assert.equal(exp.find((e) => e.node === 'c.keep').overridden_by_user, true);
});

test('REQ-638: the step explains an empty Excluded list in one line (source of the Classify step)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../src/components/startWizard/ClassifyTreeStep.jsx', import.meta.url), 'utf8');
  assert.match(src, /data-tree-out-empty[^>]*>Nothing is left out because \{plainOut\}/);
  assert.match(src, /data-tree-reason/);
});
