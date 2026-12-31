import test from 'node:test';
import assert from 'node:assert/strict';
import { groupingNothingText } from '../src/lib/runScope.js';
import { pickedScope } from '../src/lib/catalogList.js';
import { trackBuildSubmit, withPendingBuilds } from '../src/lib/implementControl.js';

const iso = (ms) => new Date(ms).toISOString();

const oneGroupCase = (fn) => {
  const text = fn({ table: 'main.s.t', records: 100, one_model: true }, []);
  assert.doesNotMatch(text, /nothing else to pick/i, 'a one-model use case never says there is nothing else to pick (REQ-266)');
  assert.doesNotMatch(text, /refused/i);
};

test('REQ-266 must-keep: the real grouping text for the whole data has no refusal or "nothing else to pick"', () => {
  oneGroupCase(groupingNothingText);
});

test('REQ-266 must-fail: a text builder that always appends "nothing else to pick" is caught', () => {
  const broken = (profile, choices) => `${groupingNothingText(profile, choices)} There is nothing else to pick here.`;
  assert.throws(() => oneGroupCase(broken), /nothing else to pick/i);
});

const C = 'cat';
const S = 'cat.s';
const unpickedCase = (fn) => {
  assert.deepEqual(fn([C], [], [], []).entries, [], 'an unpicked schema leaves no whole catalog in scope (REQ-283)');
  assert.deepEqual(fn([C], [S], [], []).entries, [S]);
};

test('REQ-283 must-keep: the real pickedScope reads the whole-catalog list, not the browse list', () => {
  unpickedCase(pickedScope);
});

test('REQ-283 must-fail: a scope that treats every listed catalog as whole is caught', () => {
  const broken = (catalogs, schemas, tables) => pickedScope(catalogs, schemas, tables, catalogs);
  assert.throws(() => unpickedCase(broken));
});

const rebuildCase = async (withPending) => {
  const click = 900000;
  const failedV1 = () => ({ use_case_id: 'uc-q', use_case_name: 'Q', spec_version: 1, status: 'failed', created_at: iso(click - 15 * 3600000) });
  withPendingBuilds([failedV1()], click - 1);
  let release = () => {};
  const held = new Promise((resolve) => { release = resolve; });
  const pending = trackBuildSubmit({ use_case_id: 'uc-q', use_case_name: 'Q' }, async () => { await held; return { session_id: '1', use_case_id: 'uc-q', spec_version: 2 }; }, null, click);
  const shown = withPending([failedV1()], click + 1000).filter((r) => r.use_case_id === 'uc-q');
  release();
  await pending;
  assert.deepEqual(shown.map((r) => [r.spec_version, r.created_at, r.status]), [[2, iso(click), 'queued']], 'the new version counts from its own submit (REQ-386)');
};

test('REQ-386 must-keep: the real overlay names v2 and counts from the click', async () => {
  await rebuildCase(withPendingBuilds);
});

test('REQ-386 must-fail: an overlay that keeps the superseded failed row is caught', async () => {
  await assert.rejects(rebuildCase((rows) => rows));
});
