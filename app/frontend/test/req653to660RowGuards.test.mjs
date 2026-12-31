import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const at = (p) => new URL(`../src/${p}`, import.meta.url);
const code = (p) => readFileSync(at(p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const SMALL = /text-(xs|caption|\[(?:[0-9]|1[0-3])px\])\b/;

test('REQ-653: no value wizard file sets text below 14px, and the question is 16px', () => {
  const files = readdirSync(at('components/valueWizard')).filter((f) => f.endsWith('.jsx'));
  assert.ok(files.length >= 8, 'the wizard folder exists');
  for (const f of files) assert.doesNotMatch(code(`components/valueWizard/${f}`), SMALL, f);
  assert.match(code('components/valueWizard/StepQuestion.jsx'), /data-step-question=""\s+className="text-base /);
});

test('REQ-657: Overview has the executive summary, then the stat tiles, then the value panel; no use-case table, no build order', () => {
  const b = code('components/results/ResultsBusiness.jsx');
  const a = b.indexOf('data-executive-summary'), s = b.indexOf('label="Techniques"'), v = b.indexOf('<RunValuePanel');
  assert.ok(a > 0 && a < s && s < v, 'order: summary, stats, value panel');
  assert.doesNotMatch(b, /OverviewTable|downloadExcel|<ValueMap/);
  assert.doesNotMatch(`${b}${code('components/ResultsInsights.jsx')}${code('components/ValueTotalsPanel.jsx')}`, /build order/i);
});

test('REQ-657: Download Excel is on the Use cases tab', () => {
  assert.match(code('pages/ResultsPage.jsx'), /Download Excel/);
});

test('REQ-658: no sort tiles above the use cases; priority pills inline; the rest under Advanced; headers carry a sort marker', () => {
  const p = code('pages/ResultsPage.jsx');
  assert.doesNotMatch(p, /SORT_ORDERS|label: 'Priority tier'|label: 'Inspire score'/);
  assert.match(p, /<Filter size=\{14\} \/>Advanced/);
  assert.doesNotMatch(p, /More filters<\/|>More filters/);
  assert.match(p, /data-sort-marker=""/);
});

test('REQ-659: Discovery cost on the Review header and the value box is a button that opens the hours', () => {
  for (const f of ['components/results/RunHeader.jsx', 'components/ValueTotalsPanel.jsx']) {
    assert.match(code(f), /<button[^>]*data-consultant-open=""[^>]*aria-label="Discovery cost: show the hours"[^>]*onClick=/, f);
  }
});

test('REQ-660: Overview carries no stages checklist and no run stepper', () => {
  const all = ['pages/ResultsPage.jsx', 'components/results/RunOutcomeBar.jsx', 'components/results/ResultsBusiness.jsx'].map(code).join('\n');
  assert.doesNotMatch(all, /reviewBarStages|PIPELINE_STAGES|data-run-stepper|stepBarStagesOf/);
});
