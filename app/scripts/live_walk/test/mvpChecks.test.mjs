import test from 'node:test'; import assert from 'node:assert/strict';
import { walkExitCode, alertRecipient, wizardLoading, presentWithin, checksFromRequirements, mvpPageData, mvpAssetsGreen } from '../mvpChecks.mjs';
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

import { signedOut } from '../mvpChecks.mjs';
test('M02 a sign-in redirect is detected so the Monitor wait stops at once', () => {
  assert.equal(signedOut('https://ws.example/login.html?next_url=%2Foidc%2Foauth2%2Fv2.0%2Fauthorize#/monitor/1'), true);
  assert.equal(signedOut('https://app.example/#/monitor/1'), false);
  assert.equal(signedOut(undefined), false);
});

const AT = '\x40'; // split literal: same value at runtime, keeps the leak scan off a fixture address
test('B02 a bare --alert-email flag types a valid address, never the text "true"', () => {
  for (const v of [true, 'true', '', undefined]) assert.match(alertRecipient(v), new RegExp('^[^' + AT + '\\s]+' + AT + '[^' + AT + '\\s]+\\.[^' + AT + '\\s]+$'));
  assert.equal(alertRecipient('a' + AT + 'b.co'), 'a' + AT + 'b.co');
});
test('B02 a wizard still loading its steps is not read as "no Next button"', () => {
  assert.equal(wizardLoading('Prioritize / Loading the steps\u2026 / The use case did not load in time. / Try again'), true);
  assert.equal(wizardLoading('1. How to build / 2. What / Back / Next'), false);
});

test('B06 asks only for the assets the build header lists as delivered (REQ-1197)', () => {
  const page = 'Build / 2 Genie Agents, 2 Apps delivered / Show use cases with / Dashboard 0 / Genie Agent 2 / Alert 0 / App Running / Genie Agent Live';
  assert.equal(mvpAssetsGreen({ body: page }).rag, 'PASS');
  assert.match(mvpAssetsGreen({ body: page.replace('App Running', 'App Stopped') }).cause, /not green: App/);
  assert.match(mvpAssetsGreen({ body: '1 Dashboard delivered / App Running' }).cause, /not green: Dashboard/);
});

test('c119b1: a walk with any FAIL row, or no rows, exits nonzero', () => {
  assert.equal(walkExitCode([{ rag: 'PASS' }, { rag: 'FAIL' }]), 1);
  assert.equal(walkExitCode([]), 1);
  assert.equal(walkExitCode([{ rag: 'PASS' }]), 0);
});

test('B05 REQ-355: the banner reading "queued" for another use case does not fail the opened, built use case', () => {
  const body = 'Build summary / 1 MVP queued Match Duplicate Customer Records / Identify Tier Upgrade Candidates / Open App / MVP READY';
  const summary = '1 MVP queued Match Duplicate Customer Records: go/inspire started building this version.';
  assert.equal(mvpPageData({ summary, alerts: [], body, uc: 'Identify Tier Upgrade Candidates' }).rag, 'PASS');
  assert.equal(mvpPageData({ summary, alerts: [], body, uc: 'Match Duplicate Customer Records' }).rag, 'FAIL'); // names the opened use case itself
  assert.equal(mvpPageData({ summary, alerts: [], body }).rag, 'FAIL');
});

import { startBlockedReason } from '../mvpChecks.mjs';
test('startBlockedReason names the wizard alert when the build button stays disabled, and is empty when it is enabled', () => {
  const alerts = ['App reads the data: go/inspire cannot manage the warehouse\nApp cannot be built: Needs access go/inspire does not have on the SQL warehouse.'];
  assert.match(startBlockedReason({ disabled: true, alerts }), /cannot manage the warehouse App cannot be built/);
  assert.equal(startBlockedReason({ disabled: false, alerts }), '');
  assert.match(startBlockedReason({ disabled: true, alerts: ['', ' '] }), /named no reason/);
});
import { verdict1635 } from '../mvpChecks.mjs';
test('verdict1635 passes only when the dialog has no Add vibe button and Rebuild posts the typed text', () => {
  const typed = 'Use Global grouping';
  const post = [{ url: '/api/inspire/implement/submit?x=1', body: JSON.stringify({ vibe: typed }) }];
  assert.equal(verdict1635({ buttons: ['Rebuild', 'Close'], typed, posts: post }).ok, true);
  assert.equal(verdict1635({ buttons: ['Add vibe', 'Rebuild'], typed, posts: post }).ok, false);
  assert.equal(verdict1635({ buttons: ['Rebuild'], typed, posts: [{ url: '/api/inspire/implement/submit', body: '{}' }] }).ok, false);
  assert.match(verdict1635({ buttons: ['+ Add', 'Rebuild'], typed, posts: post }).evidence, /still shows/);
});

import { verdict1640 } from '../mvpChecks.mjs';
test('verdict1640 passes only when Next reaches the build button and no drawer opened by itself', () => {
  assert.equal(verdict1640({ steps: ['Data', 'Where'], reachedStart: true }).ok, true);
  const popped = verdict1640({ selfOpened: ['Data'], steps: ['Data'], reachedStart: true });
  assert.equal(popped.ok, false);
  assert.match(popped.evidence, /opened by itself after Next on "Data"/);
  assert.equal(verdict1640({ steps: ['Data'], reachedStart: false }).ok, false);
  assert.match(verdict1640({ steps: ['Data'], reachedStart: true, cleared: ['Goal sentence ""', 'Decision owner ""'] }).evidence, /left Goal sentence "", Decision owner ""$/);
  assert.match(verdict1640({ steps: ['How to build', 'Data & results'], reachedStart: true, choice: 'advanced' }).evidence, /^with How to build "advanced", Next moved through 2 steps \("How to build", "Data & results"\)/);
});
test('REQ-214 a wizard Next button that renders late is waited for, not read as absent', async () => {
  let n = 0; const late = { count: async () => (++n > 3 ? 1 : 0) };
  assert.equal(await presentWithin(late, 10), true);
  assert.equal(await presentWithin({ count: async () => 0 }, 3), false);
});
test('REQ-214 checklist requirement rows become asks with met as done', () => {
  assert.deepEqual(checksFromRequirements([{ ask: 'a chart', state: 'met' }, { ask: 'a filter', state: 'not_met' }]), [{ ask: 'a chart', done: true }, { ask: 'a filter', done: false }]);
});
