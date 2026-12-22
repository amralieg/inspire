import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REAL = new URL('../src/lib/tuneFromData.js', import.meta.url);
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };

async function load(mutate) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r552j13-'));
  const file = path.join(dir, 'tune.mjs');
  writeFileSync(file, mutate(readFileSync(REAL, 'utf8')));
  try { return await import(file); } finally { rmSync(dir, { recursive: true }); }
}
const behaviour = (m) => {
  store.clear();
  const out = [];
  if (m.readTuneFromData() !== true) out.push('default-not-ticked');
  m.writeTuneFromData(false);
  if (m.readTuneFromData() !== false) out.push('untick-not-kept');
  m.writeTuneFromData(true);
  if (m.readTuneFromData() !== true) out.push('retick-not-kept');
  return out;
};
const swap = (from, to) => (s) => { assert.ok(s.includes(from), from); return s.replace(from, to); };

test('REQ-552 must-keep: real option is ticked by default and the choice persists', async () => {
  assert.deepEqual(behaviour(await load((s) => s)), []);
});
test('REQ-552 must-fail: a copy defaulting to unticked is caught', async () => {
  assert.ok(behaviour(await load(swap("!== 'false'", "=== 'true'"))).includes('default-not-ticked'));
});
test('REQ-552 must-fail: a copy that never stores the untick is caught', async () => {
  assert.ok(behaviour(await load(swap("on ? 'true' : 'false'", "'true'"))).includes('untick-not-kept'));
});
