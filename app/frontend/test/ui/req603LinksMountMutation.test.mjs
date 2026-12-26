// REQ-603: Links run automatically once Classify finishes (both paths), no click needed. Row-named must-keep and planted must-fail on the
// rule that mounts the Links step (which starts the read) while the person is still on an earlier step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMutated } from './mutatedModule.mjs';

const TABLES = [{ name: 'main.s.a' }, { name: 'main.s.b' }];

function check(wiz) {
  assert.equal(wiz.linksMounted('tree', TABLES), true, 'the links read starts while still on Classify, before Next');
  assert.equal(wiz.linksMounted('domains', TABLES), true, 'it stays mounted on later steps');
  assert.equal(wiz.linksMounted('links', []), true, 'the step itself is always mounted');
  assert.equal(wiz.linksMounted('tree', []), false, 'must-keep: nothing left in, nothing to read yet');
  assert.equal(wiz.linksMounted('tree', undefined), false);
}

test('REQ-603 must-keep: the Links step mounts and reads as soon as Classify leaves tables in', async () => {
  check(await loadMutated('startWizard.js'));
});

test('REQ-603 must-fail: a rule that waits for the Links step to be opened is caught', async () => {
  const wiz = await loadMutated('startWizard.js', "stepId === 'links' || (Array.isArray(tables) && tables.length > 1)", "stepId === 'links'");
  assert.throws(() => check(wiz), assert.AssertionError);
});
