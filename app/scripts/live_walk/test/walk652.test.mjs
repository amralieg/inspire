// REQ-652 walker: a wizard page passes only with one plain question, an explainer and a "For example:" line; REQ-661/662 walker locators follow the labels the UI renders.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { questionFailures } from '../questionCheck.mjs';
const ok = { name: 'Data', questions: 1, question: 'Which data should we measure?', explainers: 1, explainer: 'Pick the tables.', examples: 1, example: 'For example: orders' };
test('REQ-652 a page with question, explainer and example passes', () => assert.deepEqual(questionFailures(ok), []));
test('REQ-652 a page without a question fails', () => assert.equal(questionFailures({ ...ok, questions: 0, question: '' }).length, 1));
test('REQ-652 a statement instead of a question fails', () => assert.match(questionFailures({ ...ok, question: 'Datetime column' })[0], /not a plain question/));
test('REQ-652 a missing explainer or example fails', () => { assert.equal(questionFailures({ ...ok, explainers: 0, explainer: '' }).length, 1); assert.equal(questionFailures({ ...ok, examples: 0, example: '' }).length, 1); });
const w = readFileSync(new URL('../walk658_662.mjs', import.meta.url), 'utf8');
const ui = (f) => readFileSync(new URL(`../../../frontend/src/components/${f}`, import.meta.url), 'utf8');
test('REQ-661 walker: the Build cell is found by every label the row renders, not Build MVP alone', () => {
  assert.doesNotMatch(w, /\/Build MVP\/\.test/);
  for (const l of ['Build MVP', 'Rebuild MVP', 'Open MVP', 'Building']) { assert.ok(w.includes(l)); }
  assert.match(ui('results/UseCaseRow.jsx'), /label: 'Open MVP'/);
});
test('REQ-662 walker: the bulk bar button matches Re-generate docs (lowercase g) as well', () => {
  assert.doesNotMatch(w, /name: \/Generate docs\//);
  assert.match(w, /DOCS_LABEL = \/generate docs\/i/);
  assert.match(ui('ValueBulkBar.jsx'), /'Re-generate docs'/);
});
test('REQ-662 walker: scope control is optional (single mode hides it) and Infographic is ticked when not default', () => {
  assert.doesNotMatch(w, /await dialog\.locator\('\[data-doc-scope="each"\]'\)\.click\(\)/);
  assert.match(w, /if \(await scope\.count\(\)\) await scope\.click\(\)/);
  assert.match(w, /if \(\(await inf\.getAttribute\('aria-checked'\)\) !== 'true'\) await inf\.click\(\)/);
  assert.match(ui('GenerateDocsPages.jsx'), /\{!single && <div[^>]*aria-label="Documents for"/);
});
