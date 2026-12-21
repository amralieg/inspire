// REQ-660 (Amr: "remove stages form overview"): the finished run Overview carries no stages checklist (Setup, Understand the business, ...).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { RUN_PHASES } from '../src/lib/runPhases.js';

const src = new URL('../src/', import.meta.url).pathname;
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const files = walk(src).filter((p) => /\.jsx?$/.test(p));
const importing = (name) => files.filter((p) => new RegExp(`from ['"][^'"]*/${name}(\\.jsx)?['"]`).test(readFileSync(p, 'utf8'))).map((p) => p.slice(src.length));

test('REQ-660: no Review/Overview file renders the stage labels or the RunStepper strip', () => {
  const labels = RUN_PHASES.map((p) => p.label);
  assert.ok(labels.includes('Understand the business'), 'fixture: the phase model still has the label (Monitor uses it)');
  for (const f of ['pages/ResultsPage.jsx', 'components/results/RunOutcomeBar.jsx']) {
    const s = readFileSync(join(src, f), 'utf8');
    assert.doesNotMatch(s, /reviewBarStages|Pipeline stages|PIPELINE_STAGES|Understand the business|<RunStepper\b/, f);
  }
  const resultsImporters = importing('RunStepper').filter((f) => /^pages\/ResultsPage|^components\/results\//.test(f));
  assert.deepEqual(resultsImporters, []);
});

test('REQ-660 must-keep: the Monitor still shows its stages', () => {
  assert.match(readFileSync(join(src, 'pages/MonitorPage.jsx'), 'utf8'), /runPhasesOf/);
});
