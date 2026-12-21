// REQ-398 (c138g25): Mark done closes the record panel; the toast keeps Undo and Apply to N similar; Undo puts the panel back.
// Source-level proof that runs without a browser; the rendered toast width is proven by the REQ-398 test in work.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const RECORDS = read('Records.jsx');
const WORK = read('Work.jsx');

test('a closing choice that is Done closes the panel, and only a saved write does (must-fail and must-keep)', () => {
  const at = RECORDS.indexOf('const finish = (c) => async () => {');
  const finish = RECORDS.slice(at, RECORDS.indexOf('return !!saved;', at));
  assert.match(finish, /if \(saved && statusKind\(c\.status\) === 'done'\) onClose\(\);/);
  // must-fail: closing before the write returns, or on a failed write, would hide the panel with nothing saved.
  assert.equal(/onClose\(\);\s*const saved/.test(finish), false, 'the panel does not close before the write');
  assert.equal(/if \(statusKind\(c\.status\) === 'done'\) onClose/.test(finish), false, 'a failed write keeps the panel');
  // must-keep: Not an issue and Later keep working through their own paths.
  assert.ok(RECORDS.includes('dismiss(notIssue.c'), 'Not an issue keeps its reason step');
});

test('the close hands the write a reopen callback and Undo runs it only after the undo succeeded (must-fail and must-keep)', () => {
  const at = RECORDS.indexOf('const finish = (c) => async () => {');
  assert.match(RECORDS.slice(at, at + 600), /AGENT_OPEN, \{ detail: \{ pageId, recordKey: linkKey \} \}/);
  assert.match(WORK, /run: async \(\) => \{ if \(await undo\(outcome\.batch\) && reopen\) reopen\(\); \}/);
  assert.equal(/run: async \(\) => \{ reopen\(\);/.test(WORK), false, 'a failed undo does not reopen the panel');
});

test('the toast offers Undo then Apply to N similar, with the written text on one message', () => {
  assert.match(WORK, /actions: \[\.\.\.undoing, \{ label: `Apply to \$\{integer\(found\.count\)\} similar`/);
  assert.match(WORK, /toast\(text, 'info', \{ actions: undoing, ms: UNDO_MS \}\)/);
});
