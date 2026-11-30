// REQ-596: the Build wizard's first step disables a kind the capability check proved ok:false, before any choice, with the backend's sentence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { outputBlocks, blockedOutputProblems } from '../src/lib/implementWizard.js';

const ON = { apps: true, genie_spaces: true, alerts: true };
const TEXT = 'Inspire builder lacks CAN_USE on SQL warehouse wh1; an App manager can grant it with Can use under Permissions on the SQL warehouse';
const capabilities = [
  { kind: 'app', ok: true, text: '' },
  { kind: 'genie_space', ok: false, identity: 'Inspire builder', text: TEXT },
  { kind: 'alert', ok: null, text: 'could not check: the permissions API answered HTTP 500' },
];

test('a kind with ok:false is blocked at the first step with the capability sentence; ok:null and ok:true are not', () => {
  const blocks = outputBlocks(ON, null, {}, null, null, capabilities);
  assert.equal(blocks.genie_space.why, TEXT);
  assert.equal(blocks.alert, undefined, 'could not check never disables');
  assert.equal(blocks.app, undefined);
});

test('a capability block makes a ticked kind a problem on the delivery step', () => {
  const blocks = outputBlocks(ON, null, {}, null, null, capabilities);
  const problems = blockedOutputProblems({ outputs: { genie_space: true } }, blocks);
  assert.ok(problems.some((p) => p.includes(TEXT)));
});
