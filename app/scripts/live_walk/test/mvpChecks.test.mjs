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

import { discoverEndedWell } from '../mvpChecks.mjs';
test('M02: a finished Discover run passes, a failed or running one does not', () => {
  assert.equal(discoverEndedWell('Finished'), true);
  assert.equal(discoverEndedWell('Succeeded'), true);
  assert.equal(discoverEndedWell('Failed'), false);
  assert.equal(discoverEndedWell('Running'), false);
  assert.equal(discoverEndedWell(undefined), false);
});

import { reqMvpVerdict } from '../mvpChecks.mjs';
test('REQ-197 served: waiting-for-access App fails, an App with numbers passes', () => {
  assert.equal(reqMvpVerdict.served('This App is waiting for access to its data. numbers and records stay empty').rag, 'FAIL');
  assert.equal(reqMvpVerdict.served('Unusual payments ranked by amount at stake. 12 records, 3 flagged, total 4,310 over the last 30 days, filter by status').rag, 'PASS');
});
test('REQ-210 names: -v2 App and __candidate view fail', () => {
  assert.equal(reqMvpVerdict.names('', 'https://inspire-x-v2-123.databricksapps.com', '').rag, 'FAIL');
  assert.equal(reqMvpVerdict.names('view a__implement_scope__candidate', '', '').rag, 'FAIL');
  assert.equal(reqMvpVerdict.names('ok', 'https://inspire-x-123.databricksapps.com', 'ok').rag, 'PASS');
});
test('REQ-179 ready: needs a ready MVP and an Open App link', () => {
  assert.equal(reqMvpVerdict.ready({ body: '1 of 1 MVP ready', href: 'h' }).rag, 'PASS');
  assert.equal(reqMvpVerdict.ready({ body: '0 of 1 MVP ready', href: 'h' }).rag, 'FAIL');
});
test('REQ-192 rebuild entry: the walker clicks the labels the published-MVP page really offers', async () => {
  const { REBUILD_ENTRY } = await import('../mvpChecks.mjs');
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../../frontend/src/lib/implementWizard.js', import.meta.url), 'utf8');
  const label = (n) => new RegExp(`export const ${n} = '([^']+)'`).exec(src)[1];
  assert.match(label('VIBE_FEATURES_LABEL'), REBUILD_ENTRY.features);
  assert.match(label('OPEN_ALL_SETTINGS'), REBUILD_ENTRY.settings);
  assert.doesNotMatch('Change choices', REBUILD_ENTRY.features); // the old click target is not on a published MVP
});
test('REQ-214 vibe scoreboard: each ask is listed once and its state matches what the published App serves', async () => {
  const { vibeScoreboardVerdict } = await import('../mvpChecks.mjs');
  const both = [{ ask: 'a bar chart of total sales by franchise', done: true }, { ask: 'a filter on franchise', done: false }];
  assert.equal(vibeScoreboardVerdict({ checks: both, served: { chart: true, filter: false } }).rag, 'PASS');
  // the lying scoreboard of the ledger row: the chart renders but is listed unmet, the filter is not reported at all
  assert.equal(vibeScoreboardVerdict({ checks: [{ ask: 'a bar chart of total sales by franchise', done: false }], served: { chart: true, filter: false } }).rag, 'FAIL');
  assert.equal(vibeScoreboardVerdict({ checks: both, served: { chart: true, filter: true } }).rag, 'FAIL'); // filter served but listed unmet
  assert.equal(vibeScoreboardVerdict({ checks: [], served: { chart: true, filter: true } }).rag, 'FAIL');
});

// REQ-E2E-01 (qe2e01r5 B01 FAIL): a use case already built offers Open MVP, not Build MVP; a walk that names that use case with --no-start must accept it.
import { mvpListRow } from '../mvpChecks.mjs';
test('B01 must-keep: a fresh list offers Build MVP', () => {
  assert.equal(mvpListRow({ labels: ['Build MVP', 'Build MVP'] }).rag, 'PASS');
  assert.equal(mvpListRow({ labels: ['Rebuild MVP'] }).rag, 'PASS');
});
test('B01 must-keep: an already built named use case (--no-start) passes on Open MVP or Building', () => {
  assert.equal(mvpListRow({ labels: ['Open MVP'], named: true, noStart: true }).rag, 'PASS');
  assert.equal(mvpListRow({ labels: ['Building'], named: true, noStart: true }).rag, 'PASS');
});
test('B01 must-fail: no button at all, or Open MVP when a build must start, is caught', () => {
  assert.match(mvpListRow({ labels: [] }).cause, /no Build MVP button/);
  assert.match(mvpListRow({ labels: ['Open MVP'] }).cause, /no Build MVP button/);
  assert.match(mvpListRow({ labels: ['Open MVP'], named: true, noStart: false }).cause, /no Build MVP button/);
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

test('B06 asks only for the assets the build header lists as delivered (REQ-1197)', () => {
  const page = 'Build / 2 Genie Agents, 2 Apps delivered / Show use cases with / Dashboard 0 / Genie Agent 2 / Alert 0 / App Running / Genie Agent Live';
  assert.equal(mvpAssetsGreen({ body: page }).rag, 'PASS');
  assert.match(mvpAssetsGreen({ body: page.replace('App Running', 'App Stopped') }).cause, /not green: App/);
  assert.match(mvpAssetsGreen({ body: '1 Dashboard delivered / App Running' }).cause, /not green: Dashboard/);
});

// REQ-E2E-01: the Build page names the alert tile "Alerts" (ASSET_TILES), so B06 must read "Alerts OK" as the alert state, not only "Alert OK".
test('B06 reads the plural Alerts tile label as the alert state', () => {
  const base = 'App Running / Dashboard Published / Genie Agent Live';
  for (const state of ['OK', 'Triggered', 'Not checked yet']) assert.equal(mvpAssetsGreen({ body: `${base} / Alerts / ${state}` }).rag, 'PASS', state);
  assert.match(mvpAssetsGreen({ body: `${base} / Alerts / Check failed` }).cause, /Check failed/);
  assert.match(mvpAssetsGreen({ body: `${base} / Alerts / 0` }).cause, /not green: Alert$/);
});

// REQ-E2E-01: the asset tiles sit in the use-case card below the fold; B06 reads each tile's own label and state, so a body without them still verdicts on the tiles.
test('B06 reads the asset tile states passed beside the page body', () => {
  const body = 'Build / 1 alert delivered / Show use cases with / Alert 1';
  const tiles = [['App', 'Running'], ['Dashboard', 'Published'], ['Genie Agent', 'Live'], ['Alerts', 'Not checked yet']].map(([label, state]) => ({ label, state }));
  assert.equal(mvpAssetsGreen({ body, tiles }).rag, 'PASS');
  assert.match(mvpAssetsGreen({ body, tiles: tiles.map((t) => (t.label === 'Alerts' ? { ...t, state: 'Checking 4 of 6' } : t)) }).cause, /not green: Alert$/);
  assert.match(mvpAssetsGreen({ body, tiles: tiles.map((t) => (t.label === 'Alerts' ? { ...t, state: 'Check failed' } : t)) }).cause, /Check failed/);
});

// REQ-E2E-01: the Build page names the alert tile "Alerts" (ASSET_TILES), so B06 must read "Alerts OK" as the alert state, not only "Alert OK".
test('B06 reads the plural Alerts tile label as the alert state', () => {
  const base = 'App Running / Dashboard Published / Genie Agent Live';
  for (const state of ['OK', 'Triggered', 'Not checked yet']) assert.equal(mvpAssetsGreen({ body: `${base} / Alerts / ${state}` }).rag, 'PASS', state);
  assert.match(mvpAssetsGreen({ body: `${base} / Alerts / Check failed` }).cause, /Check failed/);
  assert.match(mvpAssetsGreen({ body: `${base} / Alerts / 0` }).cause, /not green: Alert$/);
});
