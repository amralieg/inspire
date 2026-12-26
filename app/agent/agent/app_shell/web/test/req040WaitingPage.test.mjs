// REQ-040: a refused read shows the one waiting page, not per-card errors. A "No access" answer inside a 200 body is converted into the waiting error.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const srcDir = join(here, '..', 'src');
const WAITING = { state: 'waiting_for_access', message: 'The App cannot read its data yet', tables: ['main.s.t'], owners: ['Dana Ortiz'] };

// A temp copy of the real api.js with its imports made absolute; `mutate` plants a broken behaviour in the copy only.
async function load(mutate = (s) => s) {
  let text = readFileSync(join(srcDir, 'api.js'), 'utf8');
  text = text.replace("from '../../../../../shared/useCaseId.mjs'", `from '${pathToFileURL(join(srcDir, '..', '..', '..', '..', '..', 'shared', 'useCaseId.mjs')).href}'`)
    .replace("from './records.js'", `from '${pathToFileURL(join(srcDir, 'records.js')).href}'`);
  text = mutate(text);
  const dir = mkdtempSync(join(tmpdir(), 'req040-'));
  const file = join(dir, `api-${Math.random().toString(36).slice(2)}.mjs`);
  writeFileSync(file, text);
  return import(pathToFileURL(file).href);
}
const answer = (status, body) => async () => ({ ok: status < 400, status, headers: { get: () => 'application/json' }, json: async () => body });
const outcome = async (api) => { try { return { ok: await api.getApp() }; } catch (error) { return { error }; } };

test('REQ-040: a 200 body that says waiting_for_access becomes the waiting error with owner and tables (must-keep, real api.js)', async () => {
  globalThis.fetch = answer(200, WAITING);
  const { error } = await outcome(await load());
  assert.equal(error?.code, 'waiting_for_access');
  assert.equal(error.calm, true);
  assert.deepEqual(error.detail.owners, ['Dana Ortiz']);
});

test('REQ-040: a refused write (403 with the waiting state) opens the same waiting error (must-keep)', async () => {
  globalThis.fetch = answer(403, WAITING);
  const { error } = await outcome(await load());
  assert.equal(error?.code, 'waiting_for_access');
});

test('REQ-040: an ordinary 200 body passes through untouched (must-keep)', async () => {
  globalThis.fetch = answer(200, { name: 'demo' });
  assert.deepEqual((await outcome(await load())).ok, { name: 'demo' });
});

test('REQ-040: a copy of api.js that no longer converts the 200 body hands the page the raw body, so the guard catches it (planted must-fail)', async () => {
  globalThis.fetch = answer(200, WAITING);
  const broken = await load((s) => { assert.match(s, /data\.state === WAITING_FOR_ACCESS_CODE/); return s.replace('data.state === WAITING_FOR_ACCESS_CODE', 'false'); });
  const result = await outcome(broken);
  assert.equal(result.error, undefined, 'the planted copy does not raise the waiting error');
  assert.notEqual((result.error || {}).code, 'waiting_for_access');
});
