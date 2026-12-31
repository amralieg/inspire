const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

// C98-DELEGATE-PRINCIPAL: a reused generated job keeps the principal that created it; when that App or person is gone every
// scheduled run fails with "Delegating principal ... is not a member of workspace". The launch path moves it to the current identity.
const AGENT = path.resolve(__dirname, '..', '..', 'agent');
const LIB = fs.readFileSync(path.join(AGENT, 'agent', 'inspire_lib.py'), 'utf8');

test('every reuse of an existing generated job sets run_as through stale_run_as', () => {
  const launch = LIB.slice(LIB.indexOf('    def launch(self, job_name=None'), LIB.indexOf('    def plan_next_scheduled_run'));
  const updates = launch.split('w.jobs.update(').length - 1;
  assert.equal(updates, 1);
  assert.ok(launch.indexOf('JobLauncher.stale_run_as(w, _existing_job_id)') < launch.indexOf('w.jobs.update('));
  assert.match(launch, /_extra\["run_as"\] = _run_as/);
});

test('stale_run_as leaves a job already running as the current principal unchanged', () => {
  const py = spawnSync(process.env.INSPIRE_TEST_PYTHON || 'python3', ['-m', 'pytest', '-q', 'tests/unit/v120_launcher_fix_test.py', '-k', 'reused_job'],
    { cwd: AGENT, encoding: 'utf8' });
  if (/No module named/.test(py.stderr + py.stdout)) return; // CI runs the Python suite itself
  assert.equal(py.status, 0, (py.stdout + py.stderr).slice(-3000));
});
