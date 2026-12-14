import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideChoices, modeOf, queueOf, stepsOf, summaryOf } from '../src/focus.js';

// REQ-542: the pure rules behind the One-by-One wizard. No React, no browser.
const ROWS = [
  { record_key: 'A', value: 30, status: 'open', label: 'Alpha' },
  { record_key: 'B', value: 90, status: 'open', label: 'Bravo' },
  { record_key: 'C', value: 60, status: 'done', label: 'Charlie' },
  { record_key: 'D', value: 90, status: 'open', label: 'Delta' },
  { record_key: 'E', value: 10, status: 'open', label: 'Echo' },
];
const QUEUE = { filter: "status = 'open'", order: { column: 'value', direction: 'desc' }, cohort_column: null };
const step = (id, kind) => ({ id, question: `Question ${id}?`, kind });
const spec = (n) => ({ steps: Array.from({ length: n }, (_, i) => step(`s${i + 1}`, i === n - 1 ? 'decide' : 'show')) });

test('queueOf filters, then orders by the column and direction, keeping the input order among equals', () => {
  assert.deepEqual(queueOf(ROWS, QUEUE).map((r) => r.record_key), ['B', 'D', 'A', 'E']);
  assert.deepEqual(queueOf(ROWS, { ...QUEUE, order: { column: 'value', direction: 'asc' } }).map((r) => r.record_key), ['E', 'A', 'B', 'D']);
  assert.equal(queueOf(ROWS, QUEUE).length, 4, 'k of n counts the filtered queue, not all rows');
  assert.deepEqual(queueOf(ROWS, { ...QUEUE, filter: "status = 'open' AND value >= 60" }).map((r) => r.record_key), ['B', 'D']);
  assert.deepEqual(queueOf([], QUEUE), []);
});

test('queueOf reads the status of a record from its action status when the row has no status column', () => {
  const rows = [{ record_key: 'A', value: 1, _inspire_status: 'Done' }, { record_key: 'B', value: 2, _inspire_status: null }, { record_key: 'C', value: 3, _inspire_status: 'In progress' }];
  assert.deepEqual(queueOf(rows, QUEUE).map((r) => r.record_key), ['C', 'B']);
});

test('stepsOf returns 2 to 5 steps with the decide step last, and rejects 1 or 6', () => {
  assert.equal(stepsOf(spec(2)).length, 2);
  assert.equal(stepsOf(spec(5)).length, 5);
  assert.equal(stepsOf(spec(3)).at(-1).kind, 'decide');
  assert.deepEqual(stepsOf(spec(1)), []);
  assert.deepEqual(stepsOf(spec(6)), []);
  const lastNotDecide = { steps: [step('a', 'show'), step('b', 'show')] };
  assert.deepEqual(stepsOf(lastNotDecide), []);
  assert.deepEqual(stepsOf(null), []);
});

test('decideChoices drops a choice whose action is not allowed', () => {
  const choices = [{ label: 'Mark done', action: 'done' }, { label: 'Approve it', action: 'approve' }, { label: 'Snooze', action: 'snooze' }];
  const spec2 = { decide: { choices } };
  assert.deepEqual(decideChoices(spec2, ['done', 'snooze']).map((c) => c.action), ['done', 'snooze']);
  assert.deepEqual(decideChoices(spec2, ['approve']).map((c) => c.action), ['approve']);
  assert.deepEqual(decideChoices(spec2, []), []);
  assert.deepEqual(decideChoices({}, ['done']), []);
});

test('summaryOf counts each action and the skipped items', () => {
  const log = [{ key: 'A', action: 'done' }, { key: 'B', action: 'done' }, { key: 'C', action: 'snooze' }, { key: 'D', action: 'skip' }, { key: 'E', action: 'skip' }];
  assert.deepEqual(summaryOf(log), { done: 2, snooze: 1, skipped: 2, total: 5 });
  assert.deepEqual(summaryOf([]), { skipped: 0, total: 0 });
});

test('modeOf follows the saved choice, and auto means one by one up to 20 items', () => {
  assert.equal(modeOf({ workMode: 'auto' }, 20), 'one');
  assert.equal(modeOf({ workMode: 'auto' }, 21), 'all');
  assert.equal(modeOf({}, 20), 'one');
  assert.equal(modeOf({}, 21), 'all');
  assert.equal(modeOf({ workMode: 'one' }, 500), 'one');
  assert.equal(modeOf({ workMode: 'all' }, 3), 'all');
});

// RC7W-W9-01: One by One asked for 200 records and the server allows 100 a page, so the wizard showed
// "limit must be a whole number from 1 to 100". Every records list the shell asks for stays inside the server cap.
test('every getRecords limit the web shell asks for is within the server list_rows cap', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const here = new URL('../src/', import.meta.url);
  const cap = Number(/"list_rows": (\d+)/.exec(readFileSync(new URL('../../server/shell_sql.py', here), 'utf8'))[1]);
  for (const name of readdirSync(here).filter((f) => /\.jsx?$/.test(f))) {
    const text = readFileSync(new URL(name, here), 'utf8');
    for (const [, ref] of text.matchAll(/getRecords\(\{[^}]*\blimit: ([A-Z_]+|\d+)/g)) {
      const value = /^\d+$/.test(ref) ? Number(ref) : Number(new RegExp(`const ${ref} = (\\d+)`).exec(text)?.[1]);
      assert.ok(value >= 1 && value <= cap, `${name}: getRecords limit ${ref} = ${value} is outside 1..${cap}`);
    }
  }
});

// C72-GENAPP-NODECISION REQ-445: every card offers a decision, and its numbers are for people.
import { ACTION_LABELS, FALLBACK_CHOICES, choicesOf, fillAnswer } from '../src/focus.js';
import { NOT_RECORDED } from '../src/format.js';

test('a card whose spec has no usable decision still offers the record actions (must fail before: only Back, Next, Skip)', () => {
  assert.deepEqual(choicesOf({}).map((c) => c.action), ['done', 'not_an_issue', 'snooze', 'assign']);
  assert.deepEqual(choicesOf({ decide: { choices: [{ label: 'Approve', action: 'approve' }] } }).map((c) => c.action), ['done', 'not_an_issue', 'snooze', 'assign']);
  assert.deepEqual(choicesOf({}, ['done']).map((c) => c.action), ['done']);
});

test('a card keeps the decisions its spec states (must keep)', () => {
  const own = { decide: { choices: [{ label: 'Mark done', detail: 'Close it', action: 'done' }, { label: 'Snooze', detail: 'Later', action: 'snooze' }] } };
  assert.deepEqual(choicesOf(own).map((c) => c.label), ['Mark done', 'Snooze']);
});

test('the answer line rounds a raw float and never prints a long decimal tail (must fail before)', () => {
  const line = fillAnswer('{record} drew {value} members.', { m: 0.15761234567 }, { value: 'm' }, 'Alpha');
  assert.ok(!/\d\.\d{3,}/.test(line), line);
  assert.equal(line, 'Alpha drew 0.16 members.');
});

test('the answer line says the App\'s one missing-data word for a missing value, never an empty gap or 0 (must fail before)', () => {
  for (const row of [{ m: null }, { m: '' }, {}, { m: 'n/a' }]) {
    assert.equal(fillAnswer('{record} drew {value} members.', row, { value: 'm' }, 'Alpha'), `Alpha drew ${NOT_RECORDED} members.`, JSON.stringify(row));
  }
  assert.equal(fillAnswer('{value}', { m: 0 }, { value: 'm' }, 'A'), '0', 'a real zero stays 0');
});

test('a year or an id is never "2K" and a small non-zero value never shows as 0 (must fail before)', () => {
  const one = (m) => fillAnswer('{value}', { m }, { value: 'm' }, 'A');
  assert.equal(one(2024), '2024');
  assert.equal(one(1500), '1500');
  assert.equal(one(1234567), '1.2M', 'a big amount still compacts');
  assert.equal(one(0.0004), '0.0004');
  assert.notEqual(one(0.0004), '0');
  assert.equal(one(0), '0');
});

test('one action list feeds the stand-in decisions and the Genie offer buttons (must fail before: a second copy)', async () => {
  const { readFileSync } = await import('node:fs');
  const parts = readFileSync(new URL('../src/AgentParts.jsx', import.meta.url), 'utf8');
  assert.ok(!/OFFER_BUTTONS/.test(parts) && /ACTION_LABELS/.test(parts));
  assert.deepEqual(FALLBACK_CHOICES.map((c) => c.label), ACTION_LABELS.map(([, label]) => label));
  assert.ok(!/not available/i.test(readFileSync(new URL('../src/focus.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '')), 'one missing-data word: NOT_RECORDED');
});

// REQ-445 / C72-GENAPP-NODECISION: the AI writes queue.filter against the record's action status as `action_status`, a column the
// rows of a generated App do not carry (the status lives in _inspire_status). The list counts 7 signals to decide, so One by one must offer 7.
test('queueOf offers every open signal when the filter names action_status and the rows carry only _inspire_status', () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({ record_key: `S${i}`, value: i, _inspire_status: i % 2 ? null : 'New' }));
  rows.push({ record_key: 'X', value: 99, _inspire_status: 'Done' });
  const queue = { filter: "action_status = 'open'", order: { column: 'value', direction: 'desc' }, cohort_column: null };
  assert.equal(queueOf(rows, queue).length, 7, 'N open signals give N records, never "Nothing needs you"');
  assert.deepEqual(queueOf(rows, { ...queue, filter: "action_status = 'done'" }).map((r) => r.record_key), ['X']);
});

// REQ-445 / C72-GENAPP-NODECISION: a generated row DOES carry the `action_status` column, holding null until someone acts, so the filter
// must fall back to the record status when the column is null, not only when it is absent. Fails on the absent-column-only rule (0 of 7).
test('queueOf offers every open signal when the rows carry action_status as null', () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({ record_key: `S${i}`, value: i, action_status: null, _inspire_status: null }));
  rows.push({ record_key: 'X', value: 99, action_status: null, _inspire_status: 'Done' });
  rows.push({ record_key: 'Y', value: 98, action_status: 'open', _inspire_status: null });
  const queue = { filter: "action_status = 'open'", order: null, cohort_column: null };
  assert.equal(queueOf(rows, queue).length, 8, '7 null-status signals plus the row whose own column says open');
});
