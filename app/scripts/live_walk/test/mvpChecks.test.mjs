import test from 'node:test'; import assert from 'node:assert/strict';
import { mvpPageData, mvpAssetsGreen } from '../mvpChecks.mjs';
const WARN = 'Notebook: No data yet / Too few usable rows / registry monitoring (0)';
const BUILT = { summary: '1 of 1 MVP ready / MVP READY WITH WARNINGS', alerts: [], body: `1 of 1 MVP ready / App Running / Genie Agent Live / Notebook ready / Job Idle / score 3.6 / ${WARN}` };
// The pre-fix check: a free-text match anywhere on the page plus a numbers floor.
const oldCheck = (text, cells = 0) => /No (data|results|rows)|Nothing to show|not found|Build failed|Loading/i.test(text) ? 'FAIL' : (cells < 1 && (text.match(/\d[\d,.]*/g) || []).length < 5 ? 'FAIL' : 'PASS');

test('B05 must-keep: a rendered page that shows a build warning passes', () => {
  assert.equal(mvpPageData(BUILT).rag, 'PASS');
  assert.equal(oldCheck(BUILT.body), 'FAIL'); // the old text match failed this page
});
test('B05 must-fail: a real empty shell is caught', () => {
  const nums = '12 Dec 2026 / 1 2 3 4 5 6';
  assert.match(mvpPageData({ summary: 'No MVP started yet / Pick any use case in the list to start its MVP.', alerts: [], body: nums }).cause, /empty shell/);
  assert.equal(oldCheck(`No MVP started yet / ${nums}`), 'PASS'); // the old check missed it
  assert.equal(mvpPageData({ summary: 'Loading the build...', alerts: [] }).rag, 'FAIL');
  assert.equal(mvpPageData({ summary: '', alerts: [] }).rag, 'FAIL');
  assert.equal(mvpPageData({ summary: '1 MVP building now', alerts: [] }).rag, 'FAIL');
  assert.equal(mvpPageData({ summary: '0 of 1 MVP ready', alerts: [] }).rag, 'FAIL');
});
test('B05 must-fail: a failed build alert is caught even when the summary reads ready', () => {
  assert.match(mvpPageData({ ...BUILT, alerts: ['Build failed: boom'] }).cause, /Build failed/);
});
test('B06 must-keep: App Running and Genie Agent Live pass, warnings notwithstanding', () => {
  assert.equal(mvpAssetsGreen(BUILT).rag, 'PASS');
});
test('B06 must-fail: a stopped or failed asset is caught', () => {
  assert.match(mvpAssetsGreen({ body: 'App Compute failed / Genie Agent Live' }).cause, /Compute failed/);
  assert.match(mvpAssetsGreen({ body: 'App Stopped / Genie Agent Live' }).cause, /App/);
  assert.match(mvpAssetsGreen({ body: 'App Running / Genie Agent Cannot read' }).cause, /Cannot read/);
  assert.equal(mvpAssetsGreen({ body: 'App Running' }).rag, 'FAIL');
});
