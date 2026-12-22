import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// REQ-057 (PRESENT): a closed record in Everything / Work offers Reopen exactly once, and the kind's Unmerge only when a merge closed it.
// The must-fail case imports a temp copy of the real records.js whose undoWordOf is planted broken; the must-keep case uses the real module.
const SRC = new URL('../src/', import.meta.url);
const BATCH = 'b'.repeat(32);
const CLOSED = { _inspire_status: 'Done', _inspire_closed_batch: BATCH, _inspire_closed_can_undo: true };

function check(m) {
  assert.equal(m.isClosed(CLOSED), true);
  assert.equal(m.isClosed({ _inspire_status: 'New' }), false);
  assert.equal(m.undoWordOf({}, true), 'Reopen', 'a closed row of a kind with no undo word says Reopen');
  assert.equal(m.needsReopen({}, BATCH), false, 'the row undo already reads Reopen, so no second Reopen button');
  assert.equal(m.needsReopen({ undo: 'Unmerge' }, BATCH), true, 'a merge-closed row keeps Unmerge and adds Reopen');
  assert.equal(m.needsReopen({}, ''), true, 'a closed row with no undo batch still offers Reopen');
}

async function plantedCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'req057-'));
  copyFileSync(new URL('format.js', SRC), join(dir, 'format.js'));
  const real = readFileSync(new URL('records.js', SRC), 'utf8');
  const broken = real.replace("meta?.undo || (closed ? 'Reopen' : 'Undo')", "meta?.undo || 'Undo'");
  assert.notEqual(broken, real, 'the planted copy must differ from the real module');
  writeFileSync(join(dir, 'records.js'), broken);
  return import(pathToFileURL(join(dir, 'records.js')).href);
}

test('REQ-057 must-fail: a records module that says Undo for a closed row is caught', async () => {
  const planted = await plantedCopy();
  assert.throws(() => check(planted), assert.AssertionError);
});

test('REQ-057 must-keep: the real records module offers Reopen once on a closed row', async () => {
  check(await import('../src/records.js'));
});
