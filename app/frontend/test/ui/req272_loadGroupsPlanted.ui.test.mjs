// REQ-272 planted must-fail: the same Load groups walk (groupingLoadGroups.ui.test.mjs) is run against the real component served with
// <LoadGroups /> swapped for nothing, in memory (uiSupport INSPIRE_UI_PLANT). It must fail; the unplanted run is the must-keep case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WALK = 'test/ui/groupingLoadGroups.ui.test.mjs';

function walk(plant) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.INSPIRE_UI_PLANT;
  if (plant) env.INSPIRE_UI_PLANT = JSON.stringify(plant);
  return spawnSync(process.execPath, ['--test', '--test-global-setup=test/ui/prebundle.mjs', WALK], { cwd: frontend, env, encoding: 'utf8', timeout: 240000 });
}

test('REQ-272 must-keep: the real Data groups step passes the Load groups walk', () => {
  const r = walk(null);
  assert.equal(r.status, 0, r.stdout.slice(-1500));
});

test('REQ-272 must-fail: with the Load groups control removed the same walk fails', () => {
  const r = walk({ file: 'components/ScopeSettings.jsx', from: '<LoadGroups profile={profile} />', to: 'null' });
  assert.notEqual(r.status, 0, 'the walk must catch a Data groups step with no Load groups control');
  assert.match(r.stdout, /Load groups|Timeout|waitFor/i);
});
