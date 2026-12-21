// REQ-609: the Review run header counts the run's own use cases (not value.n) for the discovery-cost hours, and the hours table can be seen and edited. Row-named proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { consultantSaved, consultantCounts, CONSULTANT_DEFAULTS } from '../../src/lib/consultantSaved.js';

const src = (p) => fs.readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

test('REQ-609: 32 use cases, 0 MVPs and 1 document is 208 hours, and the hours come from the editable per-kind figures', () => {
  const got = consultantSaved(consultantCounts({ useCases: 32, mvpsLive: 0, docs: 1 }));
  assert.equal(got.hours, 32 * 6 + 0 * 80 + 1 * 16);
  assert.equal(got.hours, 208);
  assert.equal(got.amount, 208 * CONSULTANT_DEFAULTS.rate_per_hour);
  const edited = consultantSaved({ use_cases: 32, mvps: 0, docs: 1 }, { hours_per_use_case: 10, hours_per_doc: 20 });
  assert.equal(edited.hours, 340, 'an edited hours figure changes the total');
  // must-fail case: a wrong count (value.n of 6 priced rows) would give a different figure than the run's 32 use cases
  assert.notEqual(consultantSaved(consultantCounts({ useCases: 6, mvpsLive: 0, docs: 1 })).hours, got.hours);
});

test('REQ-609: the run header is fed the run use case count, and the hours table has one editable row per kind with Reset and Save', () => {
  const page = src('pages/ResultsPage.jsx');
  assert.match(page, /counts=\{consultantCounts\(\{ useCases: qualityBarCounts\.useCases, mvpsLive: qualityBarCounts\.mvpsLive, docs: runDocs \}\)\}/, 'RunHeader counts come from the run, not value.n');
  const hours = src('components/ConsultantHours.jsx');
  for (const k of ['hours_per_use_case', 'hours_per_mvp', 'hours_per_doc']) assert.ok(hours.includes(k), `${k} is editable`);
  assert.match(hours, /setConsultantPrefs\(/, 'Save stores the figures');
  assert.match(hours, /Reset|typical/i, 'Reset to typical');
});
