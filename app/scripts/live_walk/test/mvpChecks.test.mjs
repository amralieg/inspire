import test from 'node:test'; import assert from 'node:assert/strict';
import { mvpPageData, mvpAssetsGreen } from '../mvpChecks.mjs';
const WARN = 'Notebook: No data yet / Too few usable rows / registry monitoring (0)';
const BUILT = { summary: '1 of 1 MVP ready / MVP READY WITH WARNINGS', alerts: [], body: `1 of 1 MVP ready / App Running / Dashboard Published / Genie Agent Live / Alert OK / Notebook ready / Job Idle / score 3.6 / ${WARN}` };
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
  // The cause shows where on the page the match sits (tile state or prose).
  assert.match(mvpAssetsGreen({ body: 'Intro / The App cannot read part of its data / tail' }).cause, /Intro \/ The App cannot read part of its data \/ tail/);
});
test('B06 must-keep: Dashboard Published with an Alert OK, Triggered or Not checked yet passes', () => {
  for (const alert of ['OK', 'Triggered', 'Not checked yet']) assert.equal(mvpAssetsGreen({ body: `App Running / Dashboard Published / Genie Agent Live / Alert ${alert}` }).rag, 'PASS', alert);
});
test('B06 must-fail (E2E-01 "App/dashboard/Genie/alert green"): a missing or unhealthy dashboard or alert is caught', () => {
  const base = 'App Running / Genie Agent Live';
  assert.match(mvpAssetsGreen({ body: `${base} / Dashboard 0 / Alert 0` }).cause, /not green: Dashboard, Alert/);
  assert.match(mvpAssetsGreen({ body: `${base} / Dashboard Published / Alert 0` }).cause, /not green: Alert$/);
  assert.match(mvpAssetsGreen({ body: `${base} / Dashboard 0 / Alert OK` }).cause, /not green: Dashboard$/);
  assert.match(mvpAssetsGreen({ body: `${base} / Dashboard Not published / Alert OK` }).cause, /not green: Dashboard/);
  assert.match(mvpAssetsGreen({ body: `${base} / Dashboard Published / Alert Check failed` }).cause, /Check failed/);
  assert.match(mvpAssetsGreen({ body: `${base} / Dashboard Published / Alert In the trash` }).cause, /In the trash/);
});

// REQ-528b: the storage step holds no storage choice, and the wizard says which storage Inspire decided.
import { mvpStorageStep } from '../mvpChecks.mjs';
const STORAGE_STEP = { radios: [], text: 'SQL warehouse for the App / SQL warehouse / Starter Warehouse / Change' };
const DECIDED = { radios: [], text: 'Storage / Fast pages (Lakebase)' };
test('B02s must-keep: no storage radio and a decided-storage line passes (Lakebase or Delta)', () => {
  assert.equal(mvpStorageStep({ steps: [STORAGE_STEP, DECIDED] }).rag, 'PASS');
  assert.equal(mvpStorageStep({ steps: [STORAGE_STEP, { radios: [], text: 'Delta, because Lakebase is not available here' }] }).rag, 'PASS');
});
test('B02s must-fail: a Lakebase or Delta radio on the storage step is caught', () => {
  assert.match(mvpStorageStep({ steps: [{ ...STORAGE_STEP, radios: ['Lakebase', 'Delta tables'] }, DECIDED] }).cause, /storage choice/);
  assert.match(mvpStorageStep({ steps: [{ ...STORAGE_STEP, radios: ['Where the App stores data'] }, DECIDED] }).cause, /storage choice/);
});
test('B02s must-fail: a missing storage step or a missing decided-storage line is caught', () => {
  assert.match(mvpStorageStep({ steps: [{ radios: [], text: 'Pages' }] }).cause, /storage step/);
  assert.match(mvpStorageStep({ steps: [STORAGE_STEP] }).cause, /decided/);
});
test('B02s must-keep: the Build step summary row "App storage" alone is the storage step and the decided line (REQ-528b)', () => {
  const build = { radios: [], text: 'What it builds / The MVP: Genie Agent, App / App storage / Fast pages (Lakebase) / SQL warehouse / Starter Warehouse' };
  assert.equal(mvpStorageStep({ steps: [{ radios: [], text: 'Pages' }, build] }).rag, 'PASS');
  assert.match(mvpStorageStep({ steps: [{ radios: [], text: 'Pages' }, { radios: [], text: 'App storage / not picked' }] }).cause, /decided/);
});

test('B06 cause quotes what the page shows beside each missing asset label (REQ-1197 diagnosis)', () => {
  const base = 'App Running / Genie Agent Live';
  assert.match(mvpAssetsGreen({ body: `${base} / Dashboard Not published yet / Alert none` }).seen, /Dashboard seen: "Dashboard Not published yet/);
  assert.match(mvpAssetsGreen({ body: `${base} / Dashboard Published` }).seen, /Alert seen: absent/);
});
test('B05 REQ-1170: the session-wide banner naming another use case building does not fail the opened, built use case', () => {
  const body = 'Build summary / 1 MVP building now Answer Sales and Payment Questions / Recommend Next Product to Each Customer / score 5.3 / Open App / MVP READY WITH WARNINGS';
  const summary = '1 MVP building now Answer Sales and Payment Questions';
  assert.equal(mvpPageData({ summary, alerts: [], body, uc: 'Recommend Next Product to Each Customer' }).rag, 'PASS');
  // the banner names the opened use case itself, or no use case is given: still a failure
  assert.equal(mvpPageData({ summary, alerts: [], body, uc: 'Answer Sales and Payment Questions' }).rag, 'FAIL');
  assert.equal(mvpPageData({ summary, alerts: [], body }).rag, 'FAIL');
  // the opened use case has no card with Open App: still an empty shell
  assert.equal(mvpPageData({ summary, alerts: [], body: 'Build summary / ' + summary, uc: 'Recommend Next Product to Each Customer' }).rag, 'FAIL');
});
