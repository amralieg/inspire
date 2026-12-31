import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { renderInfographic, SCENARIO_IDS } from '../src/lib/docgen/designs/infographic.js';
import { METRIC_HEX } from '../src/lib/metricStyle.js';

const raw = JSON.parse(fs.readFileSync(new URL('../../agent/demos/bakehouse/docs/Samples bakehouse-dbx_inspire.json', import.meta.url), 'utf8'));
const UC = raw.domains.flatMap((d) => d.use_cases)[0];
const CONTENT = (scenario) => ({
  scenario, title: 'Forecast daily demand and plan production before the shelves run empty', subtitle: 'Supply chain',
  steps: [{ title: 'Collect sales data', text: 'Daily sales by product and store flow into one table.' }, { title: 'Train a forecast model', text: 'A time series model learns seasonality and holidays.' },
    { title: 'Plan production', text: 'Batch sizes are sent to each bakery every night.' }, { title: 'Review and alert the team', text: 'Managers see exceptions and approve changes.' }],
  outcomes: [{ title: 'Less waste', text: 'Fewer unsold products.' }, { title: 'Higher availability', text: 'Popular items stay on the shelf.' }, { title: 'Faster planning', text: 'Minutes, not hours.' }],
  kpi: { value: '$2.4M', label: 'estimated yearly value' }, hero: { value: '$2.4M', label: 'estimated yearly value' }, before: [{ title: 'Spreadsheets', text: 'Each store guesses.' }, { title: 'Late reports', text: 'Numbers arrive late.' }, { title: 'Stock-outs', text: 'Customers leave.' }],
});
const LONGWORD = 'Supercalifragilisticexpialidocious'.repeat(2);
const light = resolveTheme('original', 'databricks', '', 'light');
const LONG = (scenario) => ({ ...CONTENT(scenario), steps: Array.from({ length: 5 }, (_, i) => ({ title: `Step ${i + 1} ${LONGWORD}`, text: 'Explanatory text '.repeat(30) })) });

test('REQ-1561: the timeline keeps a process diagram when no step label fits, in both orientations', () => {
  for (const o of ['portrait', 'landscape']) {
    const r = renderInfographic(UC, { orientation: o, scenario: 'timeline', theme: light, content: LONG('timeline') });
    assert.ok(/<g data-process="flow"/.test(r.svg), `timeline/${o}: no process`);
    if (o === "portrait") assert.ok(/5 steps/.test(r.svg), `timeline/${o}: the row names its steps`);
  }
});
