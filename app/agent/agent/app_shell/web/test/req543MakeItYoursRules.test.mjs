// REQ-543: "Make it yours": 3 first-start questions asked once (Skip stores the defaults), changeable in Settings, and a tour of at most 5 stops.
// Row-named proof that runs the real rules and call sites, plus a planted must-fail: each rule is re-checked on a mutated copy of its source and the check must reject it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const load = (code) => import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const mutate = (code, from, to) => { assert.ok(code.includes(from), `mutation anchor missing: ${from}`); return code.replace(from, to); };

const rulesOk = (on) => {
  assert.equal(on.QUESTIONS.length, 3, 'three first-start questions');
  assert.deepEqual(on.QUESTIONS.map((q) => q.key), ['workMode', 'help', 'motion']);
  assert.equal(on.onboardDue({ workMode: '', help: '', motion: '' }, '', false), true, 'an unasked person is asked');
  assert.equal(on.onboardDue({ workMode: 'one', help: 'guide', motion: 'calm' }, '', false), false, 'asked once: all three stored means never again');
  assert.equal(on.onboardDue({ workMode: 'one', help: '', motion: 'calm' }, '', false), true, 'one answer missing still asks');
  assert.equal(on.resolveWorkMode({ workMode: 'auto' }, 20), 'one');
  assert.equal(on.resolveWorkMode({ workMode: 'auto' }, 21), 'all');
  assert.equal(on.resolveWorkMode({ workMode: 'all' }, 3), 'all', 'an explicit choice wins over the count');
  assert.equal(on.helpAllowsTour({ help: 'expert' }), false);
  assert.equal(on.helpAllowsTour({ help: 'guide' }), true);
};
const capOk = (tour) => {
  const l = (...a) => a.map((anchor) => ({ anchor, title: anchor }));
  const seven = tour.capStops(l('decision', 'todo', 'kpis', 'value', 'saved', 'view', 'settings'), 5);
  assert.equal(seven.length, 5);
  assert.deepEqual(seven.map((s) => s.anchor), ['decision', 'todo', 'value', 'saved', 'settings']);
  assert.equal(tour.capStops(l('a', 'b'), 5).length, 2, 'a short list is kept');
};

test('REQ-543 must-keep: the real onboarding rules and the real tour cap hold', async () => {
  rulesOk(await load(src('onboarding.js')));
  capOk(await load(src('tour.js')));
});

test('REQ-543 call sites: App asks when due, Settings shows the group, the tour caps to 5 stops', () => {
  assert.match(src('App.jsx'), /onboardDue\(prefs\)/);
  assert.match(src('Settings.jsx'), /<MakeItYoursGroup \/>/);
  assert.match(src('Tour.jsx'), /const TOUR_MAX_STOPS = 5\b/);
  assert.match(src('Tour.jsx'), /capStops\([\s\S]*TOUR_MAX_STOPS\)/);
});

test('REQ-543 must-fail: a mutated onboarding rule or tour cap is caught', async () => {
  const on = src('onboarding.js');
  const tour = src('tour.js');
  const asksAgain = await load(mutate(on, "if (prefs.workMode && prefs.help && prefs.motion) return false;", ''));
  assert.throws(() => rulesOk(asksAgain), /asked once|one answer/);
  const autoAlways = await load(mutate(on, "return count <= ONE_BY_ONE_MAX ? 'one' : 'all';", "return 'one';"));
  assert.throws(() => rulesOk(autoAlways));
  const noCap = await load(mutate(tour, 'if (steps.length <= max) return steps;', 'return steps;'));
  assert.throws(() => capOk(noCap));
  const dropsTodo = await load(mutate(tour, "export const TOUR_KEEP = ['todo', 'value', 'saved', 'settings'];", 'export const TOUR_KEEP = [];'));
  assert.throws(() => capOk(dropsTodo));
});
