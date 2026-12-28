import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const T = 'c.s.orders';
const NAMES = ['id', 'brand', 'amount'];
const realPath = new URL('../src/lib/tableScope.js', import.meta.url);

const loadCopy = async (patch) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req369-'));
  const file = path.join(dir, 'tableScope.js');
  fs.writeFileSync(file, patch(fs.readFileSync(realPath, 'utf8')));
  return import(pathToFileURL(file).href);
};

const untickLeavesOut = (m) => {
  const scopes = m.mergeScopeUpdates({}, [m.readUpdateIn({}, T, 'amount', false, NAMES)], { [T]: NAMES });
  const text = m.launchTableScopeText(scopes, { tables: [T] });
  assert.notEqual(text, '', 'a column was left out, so a scope is sent');
  assert.deepEqual(JSON.parse(text)[T].columns, ['id', 'brand'], 'the unticked column is left out of the run scope');
};

test('REQ-369 (must-fail): a copy of tableScope where unticking Read keeps the column is caught', async () => {
  const broken = await loadCopy((s) => {
    const out = s.replace('known.filter((c) => c !== name)', 'known');
    assert.notEqual(out, s, 'the plant changed the copy');
    return out;
  });
  assert.throws(() => untickLeavesOut(broken), assert.AssertionError);
});

test('REQ-369 (must-keep): the real tableScope leaves the unticked column out', async () => {
  untickLeavesOut(await import('../src/lib/tableScope.js'));
});
