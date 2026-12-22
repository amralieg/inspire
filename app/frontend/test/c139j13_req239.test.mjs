import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REAL = new URL('../src/lib/permissionBus.js', import.meta.url);
const OPTIONAL = [{ statements: ['GRANT SELECT ON TABLE `main`.`s`.`settings_x` TO `app-sp`;'], principal: 'app-sp', optional: true }];
async function load(mutate) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r239j13-'));
  const file = path.join(dir, 'bus.mjs');
  writeFileSync(file, mutate(readFileSync(REAL, 'utf8')));
  try { return await import(file); } finally { rmSync(dir, { recursive: true }); }
}
function opens(m) {
  const calls = [];
  const off = m.subscribePermissions((p, extra, opts = {}) => calls.push(Boolean(opts.quiet)));
  for (let i = 0; i < 3; i += 1) m.raisePermissions(OPTIONAL);
  off();
  return calls.filter((quiet) => !quiet).length;
}

test('REQ-239 must-keep: an optional grant list opens the dialog once however many Build page opens raise it, and says Optional', async () => {
  const m = await load((s) => s);
  assert.equal(opens(m), 1);
  assert.match(m.grantAsk(OPTIONAL[0]), /^Optional/);
});
test('REQ-239 must-fail: a copy with no once-per-list memory opens every time and is caught', async () => {
  const from = 'if (memory.has(statement)) return true;';
  const m = await load((s) => { assert.ok(s.includes(from)); return s.replace(from, 'return false;'); });
  assert.notEqual(opens(m), 1);
});
