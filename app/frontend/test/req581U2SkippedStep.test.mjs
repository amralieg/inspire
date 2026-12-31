// REQ-581 (U2): a step the agent reports as "skipped" shows as skipped (neutral), never done, live or ended.
// Must-fail guard: a planted skipped row that came out "done" or "active" is caught. Must-keep: a finished row stays done.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = () => import(pathToFileURL(path.join(FRONTEND, 'src/lib/runPhases.js')).href);
let n = 0;
const row = (stage_name, status) => ({ step_id: String(++n), stage_name, step_name: `${stage_name} step`, status, last_updated: `2026-11-23T10:${String(n % 60).padStart(2, '0')}:00Z` });
const states = (phases) => Object.fromEntries(phases.map((p) => [p.key, p.state]));

test('a step reported skipped shows skipped, not done, on a live run and on an ended run', async () => {
  const { runPhasesOf } = await load();
  const rows = [row('Setup', 'ended_success'), row('Business Understanding', 'skipped')];
  assert.equal(states(runPhasesOf(rows)).context, 'skipped');
  assert.equal(states(runPhasesOf(rows, { ended: true })).context, 'skipped');
});

test('must-keep: a finished step in the same run stays done, and a warning step stays a warning', async () => {
  const { runPhasesOf } = await load();
  const out = states(runPhasesOf([row('Setup', 'ended_success'), row('Business Understanding', 'skipped'), row('Data Preparation', 'ended_warning')], { ended: true }));
  assert.equal(out.setup, 'done');
  assert.equal(out.tables, 'warning');
});
