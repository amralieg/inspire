// REQ-643: the walker must drive the wizard as built: the find card is pressed by default (a click unselects it) and the catalogs live in the Data step's embedded scope.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const walk = readFileSync(new URL('../walk643.mjs', import.meta.url), 'utf8');
const ui = (f) => readFileSync(new URL(`../../../frontend/src/components/startWizard/${f}`, import.meta.url), 'utf8');
test('REQ-643 walker: never clicks the pressed find card blind', () => { assert.match(walk, /aria-pressed/); assert.doesNotMatch(walk, /data-wiz-kind="find"\]'\)\.click\(\)/); });
test('REQ-643 walker: waits only for steps and hooks the wizard renders', () => {
  assert.doesNotMatch(walk, /data-wiz-step="find"\]/); // FindDataStep is not in the Data step
  assert.match(walk, /data-wiz-scope-catalog/); assert.match(ui('ScopeStep.jsx'), /data-wiz-scope-catalog=/);
  assert.match(ui('DataStep.jsx'), /ScopeStep embedded/);
});
test('REQ-643 walker: a failing POST is recorded with its response body, so a 403 names its reason', () => { assert.match(walk, /status\(\) >= 400 \? ' ' \+ \(await r\.text\(\)/); });
test('REQ-643 walker: a scope of over 100 tables arrives all Excluded, so the walker moves one schema to Included with hooks the tree step renders', () => {
  const tree = ui('ClassifyTreeStep.jsx');
  assert.match(tree, /more than 100 tables/);
  for (const h of ['data-tree-expand=', 'data-tree-item=', 'data-tree-list=', 'Include selected']) assert.ok(tree.includes(h), h);
  assert.match(walk, /schema moved to Included/); assert.match(walk, /Include selected/);
});
