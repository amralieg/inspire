// REQ-648: Review & start has one run per domain ranked by business fit (best first), select all / deselect all with all selected by default, and unselected runs wait (Deferred);
// the Runs page has Active and Deferred tabs and a top line naming the next best run and its benefit. Runs the real planner (src/lib/runPlanner.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planRuns, toggleRun, footerText } from '../../src/lib/runPlanner.js';
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';

const plan = () => planRuns({ domains: DOMAINS, hubs: HUBS });
const label = (r) => [r.domain, ...(r.subdomains || [])].join('/');
const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

test('REQ-648: runs are ranked by business fit, best first, every run selected by default, each with its benefit text', () => {
  const { runs } = plan();
  assert.equal(label(runs[0]), 'Orders');
  assert.equal(runs[0].signalText, 'late deliveries, returns');
  const signals = runs.map((r) => r.signal ?? 0);
  assert.deepEqual([...signals].sort((a, b) => b - a), signals, 'signal never rises down the list');
  assert.ok(runs.every((r) => r.selected === true));
  assert.deepEqual(runs.map((r) => r.order), runs.map((_, i) => i + 1));
});

test('REQ-648: deselecting runs makes them Waits (deferred) and the footer counts both sides; selecting again restores', () => {
  let s = plan();
  const n = s.runs.length;
  assert.equal(footerText(s, 'Discover'), `${n} Runs now, 0 Waits`);
  for (const r of s.runs) s = toggleRun(s, r.id);
  assert.equal(footerText(s, 'Discover'), `0 Runs now, ${n} Waits`);
  s = toggleRun(s, s.runs[0].id);
  assert.equal(footerText(s, 'Discover'), `1 Runs now, ${n - 1} Waits`);
});

test('REQ-648: the step offers Select all and Deselect all and blocks Next with "Select at least one run to start."', () => {
  const s = src('components/startWizard/RunsPlanStep.jsx');
  assert.match(s, /\['Select all', /);
  assert.match(s, /\['Deselect all', /);
  assert.match(s, /!selected \? 'Select at least one run to start\.'/);
  assert.match(s, /onReady\?\.\(!checking && !error && selected > 0\)/);
});

test('REQ-648: the Runs page has Active and Deferred tabs and names the next best run, first queued by plan order else the best deferred', () => {
  const s = src('pages/RunsPage.jsx');
  assert.match(s, /\{ id: 'active', label: 'Active' \}, \{ id: 'deferred', label: 'Deferred' \}/);
  assert.match(s, /const nextBest = upNext\[0\] \|\| runs\.filter\(\(r\) => r\.status === 'deferred'\)\.sort\(byOrder\)\[0\]/);
  assert.match(s, /data-next-best-run/);
  assert.match(s, /Next best run: /);
});
