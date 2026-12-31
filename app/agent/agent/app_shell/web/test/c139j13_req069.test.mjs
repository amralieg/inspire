import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const SRC = new URL('../src/', import.meta.url).pathname;
async function load(mutate) {
  const dir = mkdtempSync(path.join(SRC, '..', '.r069j13-'));
  cpSync(SRC, dir, { recursive: true });
  const f = path.join(dir, 'links.js');
  writeFileSync(f, mutate(readFileSync(f, 'utf8')));
  try { return await import(`${f}?${Math.random()}`); } finally { rmSync(dir, { recursive: true, force: true }); }
}
const problems = (m) => {
  const out = [];
  const ids = m.workTabs([{ id: 'New', label: 'New' }]).map(([id]) => id);
  if (JSON.stringify(ids) !== JSON.stringify(['open', 'New', m.UNCHECKED_TAB, 'mine', 'all'])) out.push('tabs');
  if (m.tabCount({ open: 5, mine: 2, all: 9, unchecked: 1, choices: { New: 3 } }, 'New') !== 3) out.push('count');
  if (!/overdue/.test(JSON.stringify(m.fixThis({ records: { columns: [] } }, [], null, null, { focus: 'overdue' })))) out.push('fix-focus');
  return out;
};
const swap = (from, to) => (s) => { assert.ok(s.includes(from), from); return s.replace(from, to); };

test('REQ-069 must-keep: a copy of the real Work tabs module keeps tabs, counts and the Fix this focus', async () => {
  assert.deepEqual(problems(await load((s) => s)), []);
});
test('REQ-069 must-fail: a copy without the Mine tab is caught', async () => {
  assert.ok(problems(await load(swap("['mine', 'Mine'], ", ''))).includes('tabs'));
});
