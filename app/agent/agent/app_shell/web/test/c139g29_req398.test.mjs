// REQ-398 (c139g29, PRESENT): Mark done closes the record panel, the toast offers Undo and Apply to N similar, and Undo reopens the panel.
// The checker reads src/Records.jsx and src/Work.jsx; each must-fail case plants a mutation of the real source that the checker must flag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const RECORDS = read('Records.jsx');
const WORK = read('Work.jsx');

function violations(records, work) {
  const out = [];
  const at = records.indexOf('const finish = (c) => async () => {');
  const finish = at < 0 ? '' : records.slice(at, records.indexOf('return !!saved;', at));
  if (!/if \(saved && statusKind\(c\.status\) === 'done'\) onClose\(\);/.test(finish)) out.push('no-close-after-saved-done');
  if (/onClose\(\);\s*const saved/.test(finish)) out.push('closes-before-write');
  if (!/AGENT_OPEN, \{ detail: \{ pageId, recordKey: linkKey \} \}/.test(records.slice(at, at + 600))) out.push('no-reopen-callback');
  if (!/run: async \(\) => \{ if \(await undo\(outcome\.batch\) && reopen\) reopen\(\); \}/.test(work)) out.push('undo-does-not-reopen-after-success');
  if (!/actions: \[\.\.\.undoing, \{ label: `Apply to \$\{integer\(found\.count\)\} similar`/.test(work)) out.push('no-apply-to-similar');
  if (!/toast\(text, 'info', \{ actions: undoing, ms: UNDO_MS \}\)/.test(work)) out.push('no-undo-action');
  return out;
}
const swap = (src, from, to) => { assert.ok(src.includes(from), `mutation anchor exists: ${from}`); return src.replace(from, to); };

test('REQ-398 must-keep: the real source closes on done, offers Undo and Apply to similar, and reopens after a successful Undo', () => {
  assert.deepEqual(violations(RECORDS, WORK), []);
});

test('REQ-398 must-fail: Mark done that no longer closes the panel is caught', () => {
  const bad = swap(RECORDS, "if (saved && statusKind(c.status) === 'done') onClose();", '');
  assert.ok(violations(bad, WORK).includes('no-close-after-saved-done'));
});

test('REQ-398 must-fail: closing on a failed write (no saved check) is caught', () => {
  const bad = swap(RECORDS, "if (saved && statusKind(c.status) === 'done') onClose();", "if (statusKind(c.status) === 'done') onClose();");
  assert.ok(violations(bad, WORK).includes('no-close-after-saved-done'));
});

test('REQ-398 must-fail: Undo that reopens even when the undo failed, or never reopens, is caught', () => {
  const always = swap(WORK, 'if (await undo(outcome.batch) && reopen) reopen();', 'await undo(outcome.batch); if (reopen) reopen();');
  assert.ok(violations(RECORDS, always).includes('undo-does-not-reopen-after-success'));
  const never = swap(WORK, 'if (await undo(outcome.batch) && reopen) reopen();', 'await undo(outcome.batch);');
  assert.ok(violations(RECORDS, never).includes('undo-does-not-reopen-after-success'));
});

test('REQ-398 must-fail: a toast without Undo or without Apply to N similar is caught', () => {
  assert.ok(violations(RECORDS, swap(WORK, '{ actions: undoing, ms: UNDO_MS }', '{ ms: UNDO_MS }')).includes('no-undo-action'));
  assert.ok(violations(RECORDS, swap(WORK, 'actions: [...undoing, { label: `Apply to', 'actions: [{ label: `Apply to')).includes('no-apply-to-similar'));
});

test('REQ-398: the toast text is held to two lines so Undo and Apply to N similar stay in view', () => {
  const rule = read('styles/work.css').split('\n').find((l) => l.startsWith('.toast-t{')) || '';
  assert.match(rule, /-webkit-line-clamp:2/);
  assert.match(rule, /overflow:hidden/);
});
