// REQ-616 (walk616e): dry-run of the walk selector rules, no browser. Each rule failed on the walk616d scripts.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const BP = require('../lib/businessProfiles');

const dir = path.join(__dirname, '..', '..', 'scripts', 'live_walk');
const lib = () => import(path.join(dir, 'walk616_lib.mjs'));

test('a saved-profile card is picked by button role and name, never by role=option', async () => {
  const L = await lib();
  const card = `${L.FIXTURE_PROFILE}: updated by someone on 1 Jan`;
  assert.ok(L.profileCardName().test(card));
  assert.ok(!L.profileCardName().test('No profile'));
  // the buttons of walk616d O03: nothing but non-card buttons, so nothing to pick
  assert.equal(L.firstProfileCard(['Close', 'No profile', 'Try it on sample tables', 'Cancel', 'Next']), '');
  assert.equal(L.firstProfileCard(['Close', 'No profile', card, 'Next']), card);
  const own = fs.readFileSync(path.join(dir, 'walk616_own.mjs'), 'utf8');
  assert.ok(!/\[role=option\]/.test(own.split('const card =')[1].split('\n')[0]), 'profile pick must not look for role=option');
  assert.match(own, /locator\('button'\)\.filter\(\{ hasText: profileCardName\(\) \}\)/); // the card's accessible name is not its text: match the text
});

test('the fixture profile body is one the App accepts', async () => {
  const L = await lib();
  const saved = BP.profileToSave(L.fixtureProfileBody());
  assert.equal(saved.error, undefined);
  assert.equal(saved.name, L.FIXTURE_PROFILE);
  assert.equal(saved.overwrite, true);
});

test('noeffect label rule keeps its exact and prefix matches', async () => {
  const { labelMatches } = await lib();
  assert.ok(labelMatches('Change', 'Change'));
  assert.ok(labelMatches('01 Start', 'Start')); // a 4-character prefix is allowed
  assert.ok(labelMatches('01 Start', '01 Start'));
  assert.ok(labelMatches('X Change', 'Change'));
  assert.ok(!labelMatches('Unchanged value', 'Change'));
  assert.ok(labelMatches('Switch to dark mode', /^Switch to (light|dark) mode$/i));
});

test('the walk waits for an in-flight run check instead of clicking over it', async () => {
  const { trackInflight, awaitIdle } = await lib();
  const page = Object.assign(new EventEmitter(), { waitTimeout: 0, waitForTimeout: async (ms) => { page.waited += ms; if (page.waited >= 1200) page.emit('requestfinished', req); } , waited: 0 });
  const req = { url: () => 'https://app.example/api/run/check' };
  const t = trackInflight(page);
  page.emit('request', req); page.emit('request', { url: () => 'https://app.example/api/other' });
  assert.equal(t.n, 1);
  assert.equal(await awaitIdle(page, t, { debounceMs: 700, maxMs: 5000, stepMs: 500 }), true);
  assert.equal(t.n, 0);
  assert.ok(page.waited >= 1200, 'did not return while the check was in flight');
  // a check that never answers is reported, not waited on forever
  const stuck = trackInflight(Object.assign(new EventEmitter(), {}), '/x'); stuck.n = 1;
  const p2 = { waitForTimeout: async () => {} };
  assert.equal(await awaitIdle(p2, stuck, { debounceMs: 0, maxMs: 1000, stepMs: 500 }), false);
});

test('the noeffect walk can run on an empty-runs state and says why a control is missing', () => {
  const s = fs.readFileSync(path.join(dir, 'walk616_noeffect.mjs'), 'utf8');
  assert.match(s, /a\['empty-runs'\]/);
  assert.match(s, /\/api\/inspire\/sessions/);
  assert.match(s, /failedAt/);
  assert.match(s, /visibleControls/);
});

test('a Permission Required modal is closed and reported before a click', async () => {
  const { dismissBlockers } = await lib();
  let clicked = 0; const btn = { first: () => ({ click: async () => { clicked++; } }) };
  const dlg = { count: async () => 1, first: () => ({ innerText: async () => 'Permission Required  go/inspire reads this', getByRole: () => btn }) };
  const page = { locator: () => ({ filter: () => dlg }), waitForTimeout: async () => {} };
  assert.match(await dismissBlockers(page), /Permission Required/); assert.equal(clicked, 1);
  assert.equal(await dismissBlockers({ locator: () => ({ filter: () => ({ count: async () => 0 }) }) }), '');
  assert.match(fs.readFileSync(path.join(dir, 'walk616_noeffect.mjs'), 'utf8'), /dismissedPermissionModal/);
});

test('walk616f: a selected radio card or pressed toggle is a current marker, a plain button is not', async () => {
  const { isCurrentMarker } = await lib();
  assert.ok(isCurrentMarker('aria-checked=true'));
  assert.ok(isCurrentMarker('aria-current=page'));
  assert.ok(isCurrentMarker('aria-pressed=true'));
  assert.ok(!isCurrentMarker('aria-checked=false'));
  assert.ok(!isCurrentMarker(''));
});

test('walk616f: every noeffect row starts on a fresh page and measures the landing scroller', async () => {
  const L = await lib();
  const calls = [];
  await L.freshPage({ goto: async (u) => { calls.push(u); } }, 'https://app.example/#/start');
  assert.deepEqual(calls, ['about:blank', 'https://app.example/#/start']); // a hash-only goto keeps the modal of the row before
  const ne = fs.readFileSync(path.join(dir, 'walk616_noeffect.mjs'), 'utf8');
  assert.match(ne, /freshPage\(page, `\$\{APP\}\/\$\{route\}`\)/);
  assert.match(ne, /\[data-landing-slides\]/); // the Home section buttons scroll that container, not the window
  assert.ok(!/await page\.goto\(`\$\{APP\}\/\$\{route\}`/.test(ne));
});

test('walk616h: a control centred outside the viewport width is not pickable, one inside is', async () => {
  const { reachableX } = await lib();
  assert.ok(reachableX({ x: 100, y: 5, width: 24, height: 24 }, 1440));
  assert.ok(!reachableX({ x: 1500, y: 5, width: 24, height: 24 }, 1440)); // clipped carousel strip
  assert.ok(!reachableX({ x: -80, y: 5, width: 24, height: 24 }, 1440));
  assert.ok(!reachableX(null, 1440));
  assert.match(fs.readFileSync(path.join(dir, 'walk616_noeffect.mjs'), 'utf8'), /reachableX\(await el\.boundingBox/);
});
