// REQ-599: row-named must-keep and planted must-fail. A copy of the wizard module with the default flipped to the service principal
// must be caught by the same assertions that pass on the real module.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '..', '..', '..');

async function load(mutate) {
  // the mutated copy sits beside the original so its relative imports resolve; it is removed again at once
  const lib = path.join(app, 'frontend', 'src', 'lib');
  const copy = path.join(lib, `.req599Mutation${process.pid}${Math.random().toString(36).slice(2)}.mjs`);
  const src = fs.readFileSync(path.join(lib, 'implementWizard.js'), 'utf8');
  const out = mutate(src);
  if (mutate !== String) assert.notEqual(out, src, 'the planted mutation must change the module');
  fs.writeFileSync(copy, out);
  try { return await import(pathToFileURL(copy).href); } finally { fs.rmSync(copy, { force: true }); }
}

function check(m) {
  const spec = m.defaultSpecFromUseCase({ id: 'UC-1', name: 'Predict churn' }, {});
  assert.equal(m.APP_ACCESS_DEFAULT, 'user');
  assert.equal(spec.outputs.app_access, 'user');
  assert.equal(m.specFromLatest({ spec_json: { outputs: { app_access: 'bogus' } } }, spec, {}).outputs.app_access, 'user');
}

test('REQ-599 must-keep: the real module defaults every viewer to their own identity', async () => {
  check(await load(String));
});

test("REQ-599 must-fail: a module whose default is the service principal is caught", async () => {
  const mutated = await load((s) => s.replace("export const APP_ACCESS_DEFAULT = 'user'", "export const APP_ACCESS_DEFAULT = 'sp'"));
  assert.throws(() => check(mutated), /Expected values to be strictly equal|AssertionError/);
});
