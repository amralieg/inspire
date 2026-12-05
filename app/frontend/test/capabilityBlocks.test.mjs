// REQ-596: after the choice, a kind the capability check proved ok:false is blocked with the backend's sentence; passes and ok:null show nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { outputBlocks, blockedOutputProblems } from '../src/lib/implementWizard.js';

const ON = { apps: true, genie_spaces: true, alerts: true };
const TEXT = 'go/inspire builder lacks CAN_USE on SQL warehouse wh1; an App manager can grant it with Can use under Permissions on the SQL warehouse';
const failing = [
  { kind: 'app', ok: true, text: '' },
  { kind: 'genie_space', ok: false, identity: 'go/inspire builder', text: TEXT },
  { kind: 'alert', ok: null, text: '' },
];

test('a kind with ok:false is blocked with the capability sentence; ok:null and ok:true are not', () => {
  const blocks = outputBlocks(ON, null, {}, null, null, failing);
  assert.equal(blocks.genie_space.why, TEXT);
  assert.equal(blocks.alert, undefined, 'could not check never blocks');
  assert.equal(blocks.app, undefined);
});

test('a capability block makes a ticked kind a problem on the delivery step', () => {
  const problems = blockedOutputProblems({ outputs: { genie_space: true } }, outputBlocks(ON, null, {}, null, null, failing));
  assert.ok(problems.some((p) => p.includes(TEXT)));
});

test('every chosen kind granted, or a probe that could not run, shows no capability block at all', () => {
  const granted = ['app', 'genie_space', 'dashboard', 'alert', 'implement_job'].map((kind) => ({ kind, ok: true, text: '' }));
  assert.deepEqual(outputBlocks(ON, null, {}, null, null, granted), {});
  assert.deepEqual(outputBlocks(ON, null, {}, null, null, granted.map((c) => ({ ...c, ok: null }))), {});
});

test('the Start wizard makes no capabilities request and renders no capability element on mount', () => {
  const src = readFileSync(new URL('../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
  assert.ok(!src.includes('implement/capabilities'));
  assert.ok(!src.includes('data-wiz-capability'));
});

test('the Build wizard reads capabilities only from the preflight, never from the step-1 context', () => {
  const src = readFileSync(new URL('../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  assert.ok(!src.includes('context?.capabilities'));
});

test('the App lacking Service principal: User on the builder blocks Build on the delivery step with its one sentence', () => {
  const JOB = 'go/inspire App lacks the Service principal: User role on service principal go/inspire builder; an App manager can grant it with Permissions on the go/inspire builder service principal, role Service principal: User';
  const problems = blockedOutputProblems({ outputs: { dashboard: true } }, {}, [{ kind: 'implement_job', ok: false, text: JOB }]);
  assert.ok(problems.includes(JOB), problems.join(' | '));
});

test('an implement_job probe that could not run, or that passed, adds no problem', () => {
  for (const ok of [null, true]) assert.deepEqual(blockedOutputProblems({ outputs: { dashboard: true } }, {}, [{ kind: 'implement_job', ok, text: '' }]), []);
});

test('the Build wizard hands the preflight capabilities to the delivery-step problems', () => {
  const src = readFileSync(new URL('../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /outputBlocks: blocks, capabilities/);
});
