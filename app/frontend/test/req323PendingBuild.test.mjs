// REQ-323: a submitted build shows as queued at once, survives a tab reload, and a build that never lands is dropped after the TTL.
// Each must-fail imports a mutated copy of the real implementControl.js with one guard removed, and the same checks catch it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC = path.resolve(import.meta.dirname, '..', 'src', 'lib', 'implementControl.js');
let n = 0;
const load = async (from, to) => {
  const src = fs.readFileSync(SRC, 'utf8');
  if (from) assert.ok(src.includes(from), `mutation site exists: ${from}`);
  const copy = path.join(path.dirname(SRC), `__req323_${n++}_implementControl.js`);
  fs.writeFileSync(copy, from ? src.replace(from, to) : src);
  try { return await import(pathToFileURL(copy).href); } finally { fs.rmSync(copy, { force: true }); }
};
const withStorage = async (fn) => {
  const store = new Map();
  globalThis.sessionStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  try { return await fn(); } finally { delete globalThis.sessionStorage; }
};
// What a person sees: after submit and after a tab reload, the build is a queued row; long after, a build that never landed is gone.
const seen = async (from, to) => withStorage(async () => {
  const first = await load(from, to);
  first.markBuildPending('uc-r323', { name: 'Churn', version: 1 }, Date.now());
  const queuedAtOnce = first.withPendingBuilds([]).map((r) => [r.use_case_id, r.status, r.pending]);
  const reloaded = await load(from, to);
  const afterReload = reloaded.withPendingBuilds([]).map((r) => r.use_case_id);
  const afterTtl = reloaded.withPendingBuilds([], Date.now() + first.PENDING_BUILD_TTL_MS + 1000).map((r) => r.use_case_id);
  return { queuedAtOnce, afterReload, afterTtl };
});

test('REQ-323 must-keep: queued at once, still queued after a reload, gone after the TTL', async () => {
  const s = await seen();
  assert.deepEqual(s.queuedAtOnce, [['uc-r323', 'queued', true]]);
  assert.deepEqual(s.afterReload, ['uc-r323']);
  assert.deepEqual(s.afterTtl, []);
});

test('REQ-323 must-fail: no overlay, no saved store, or no TTL drop each change what the person sees', async () => {
  const keep = await seen();
  const noSave = await seen('function savePendingBuilds() {', 'function savePendingBuilds() { return;');
  assert.notDeepEqual(noSave.afterReload, keep.afterReload, 'without the saved store a reload loses the queued build');
  const noTtl = await seen('now - entry.at > PENDING_BUILD_TTL_MS', 'false');
  assert.notDeepEqual(noTtl.afterTtl, keep.afterTtl, 'without the TTL a build that never lands stays as a ghost');
  const noMark = await seen('PENDING_BUILDS.set(id, {', 'void ({');
  assert.notDeepEqual(noMark.queuedAtOnce, keep.queuedAtOnce, 'without the mark the submit shows nothing');
});
