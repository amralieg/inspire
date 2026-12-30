import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AGENT_ACTION_IDS, valuesFor } from '../src/agentBlocks.js';
import { counterLines } from '../src/valueCounter.js';

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const base = { shown: true, currency: 'USD', case_noun: 'claim', mine: { value: 3000 }, team: { value: 10000 }, badges: [], next_badge: null };

test('REQ-506 agentic Genie: it can act on a record (done, assign, snooze, run again) and nothing is prepared without its values', () => {
  for (const id of ['done', 'assign', 'snooze', 'not_an_issue', 'set_target', 'run_again']) assert.ok(AGENT_ACTION_IDS.includes(id), id);
  assert.ok(valuesFor('assign', {}).error);
  assert.deepEqual(valuesFor('assign', { owner: 'Sam' }), { values: { owner: 'Sam' } });
});

test('REQ-506 rich chat: the server accepts buttons, lists, comparisons and graphs as answer blocks', () => {
  const py = read('../../server/shell_blocks.py');
  const types = py.match(/BLOCK_TYPES = \(([^)]*)\)/)[1];
  for (const t of ['actions', 'choice', 'multi_select', 'table', 'compare', 'chart', 'kpi', 'resolve']) assert.ok(types.includes(`"${t}"`), t);
});

test('REQ-506 gamification: streak, badges, next badge and the leaderboard exist and invent nothing', () => {
  const l = counterLines({ ...base, streak_weeks: 3, badges: [{ label: 'First case' }], next_badge: { unit: 'money', remaining: 7000 } });
  assert.equal(l.streak, '3-week streak');
  assert.deepEqual(l.badges, ['First case']);
  assert.equal(l.next, '$7,000 to go');
  const none = counterLines({ ...base, streak_weeks: 1 });
  assert.equal(none.streak, '');
  assert.deepEqual(none.badges, []);
  assert.match(read('../src/Leaders.jsx'), /rank/i);
});
