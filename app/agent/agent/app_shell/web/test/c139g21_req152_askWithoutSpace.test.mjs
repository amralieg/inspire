// REQ-152: Ask stays on when the App's own agent can answer, even with no Genie space. c139g21 adds a planted regression
// (the old "enabled only" rule) that the same checks must catch, and ties Genie.jsx to the shared rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { genieOf, genieOn } from '../src/genieAsk.js';

const here = dirname(fileURLToPath(import.meta.url));
const page = (genie) => ({ pages: [{ id: 'n01', genie: { enabled: false, agent: false, title: '', url: '', note: '', ...genie } }] });

function check(on) {
  assert.equal(on(page({ agent: true }), 'n01'), true, 'agent-only page: Ask on');
  assert.equal(on(page({}), 'n01', 'agent'), true, 'cold cache with agent mode: Ask on');
  assert.equal(on(page({ enabled: true }), 'n01'), true, 'space page: Ask on');
  assert.equal(on(page({}), 'n01'), false, 'no space and no agent: Ask off');
}

test('REQ-152 must-keep: genieOn keeps Ask on for an agent with no Genie space', () => {
  check(genieOn);
  assert.equal(genieOf(page({ agent: true }), 'n01').url, '');
});

test('REQ-152 must-fail: the old rule (Ask on only when a space exists) is caught', () => {
  const old = (app, id) => Boolean(genieOf(app, id).enabled);
  assert.throws(() => check(old), assert.AssertionError);
});

test('REQ-152 the Ask panel in Genie.jsx decides through genieOn, not through the space flag', () => {
  const src = readFileSync(join(here, '..', 'src', 'Genie.jsx'), 'utf8');
  const rule = /const on = Boolean\(home\) && genieOn\(app, key, mode\?\.mode\);/;
  assert.match(src, rule);
  assert.doesNotMatch(src.replace(rule, 'const on = Boolean(home) && info.enabled;'), rule, 'the planted old line no longer matches');
  assert.doesNotMatch(src, /Boolean\(home\) && info\.enabled/);
});
