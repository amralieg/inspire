// REQ-542: the One-by-One wizard: a decision on every card, the finish summary, the queue order, Compare and Ask Genie in place (Focus.jsx).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mutated, realSrc } from './mutate.mjs';

const ROWS = [{ k: 'A', v: 30 }, { k: 'B', v: 90 }, { k: 'C', v: 10 }];

function proof(m) {
  // a card always offers a decision, even when the spec lists none
  assert.deepEqual(m.choicesOf({}, ['done', 'snooze']).map((c) => c.action), ['done', 'snooze']);
  // the finish summary counts decisions and skipped cards
  assert.deepEqual(m.summaryOf([{ key: 'A', action: 'done' }, { key: 'B', action: 'skip' }]), { done: 1, skipped: 1, total: 2 });
  // the queue is ordered by the spec
  assert.deepEqual(m.queueOf(ROWS, { order: { column: 'v', direction: 'desc' } }).map((r) => r.k), ['B', 'A', 'C']);
  // a decision sends the owner's note for the action
  assert.deepEqual(m.actionValues('snooze', '2026-01-01'), { snooze_until: '2026-01-01' });
}

test('REQ-542 must-keep: the real focus.js delivers decision, summary, queue order and action values', async () => {
  proof(await realSrc('focus.js'));
});

test('REQ-542 must-fail: a card with no decision (stand-in list emptied) is caught', async () => {
  const bad = await mutated('focus.js', 'return FALLBACK_CHOICES.filter((c) => ok.has(c.action));', 'return [];');
  assert.throws(() => proof(bad));
});

test('REQ-542 must-fail: a summary that drops skipped cards is caught', async () => {
  const bad = await mutated('focus.js', "const name = entry.action === 'skip' ? 'skipped' : entry.action;", "const name = entry.action === 'skip' ? 'ignored' : entry.action;");
  assert.throws(() => proof(bad));
});

test('REQ-542 call sites: Focus.jsx has the compare toggle, Ask Genie in place and the decision call', () => {
  const t = readFileSync(new URL('../src/Focus.jsx', import.meta.url), 'utf8');
  assert.match(t, /data-focus-compare/);
  assert.match(t, /askGenie as sendAsk/);
  assert.match(t, /sendAsk\(/);
  assert.match(t, /actRecords\(/);
  assert.match(t, /choicesOf\(spec\)/);
  assert.match(t, /summaryOf\(log\)/);
});
