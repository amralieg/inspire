// REQ-338: the int2 suite run reported backend failures where (a) the wizard's checked sections lost app_experience and (b) a permission reason
// told the person to ask an admin. Both guards below run the real code path and carry a planted must-fail and a must-keep case.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..', '..');
const INSTRUCTION = /admin|try again|check again|\bask (your|an|the|\$\{|data)|re-run/i;
const PRINCIPAL = 'someone@example.com';
// One refusal fixture per branch of permissionFor (warehouse, catalog, schema, table read, table MODIFY).
const REFUSALS = [
  'User does not have CAN USE on SQL warehouse abc123def.',
  'PERMISSION_DENIED: User does not have USE CATALOG on Catalog `cat1`.',
  'PERMISSION_DENIED: User does not have USE SCHEMA on Schema `cat1.sch1`.',
  'PERMISSION_DENIED: User does not have SELECT on Table `cat1.sch1.tbl1`.',
  'PERMISSION_DENIED: User does not have MODIFY on Table `cat1.sch1.tbl1`.',
];
const reasonTexts = (mod) => REFUSALS.flatMap((m) => {
  const p = mod.permissionFor(m, PRINCIPAL);
  assert.ok(p, `no permission payload for: ${m}`);
  return [[p.why, ...(p.instructions || [])].join(' ')];
});
const withMutatedCopy = (rel, mutate, fn) => {
  const src = path.join(ROOT, rel);
  const copy = path.join(path.dirname(src), `__req338_${path.basename(src)}`);
  fs.writeFileSync(copy, mutate(fs.readFileSync(src, 'utf8')));
  try { return fn(copy); } finally { fs.rmSync(copy, { force: true }); }
};

test('REQ-338 permission reasons: the real permissionFor says only why for every refusal; a mutated module that adds admin/Try again is caught', () => {
  const real = reasonTexts(require('../lib/permissionError'));
  assert.equal(real.length, REFUSALS.length);
  assert.deepEqual(real.filter((t) => INSTRUCTION.test(t || '')), [], 'must-keep: every real reason is a plain why');
  const bad = withMutatedCopy('backend/lib/permissionError.js',
    (t) => t.replace('and the App cannot use it yet.`', 'Ask your workspace admin to run these, then click Try again.`'),
    (copy) => reasonTexts(require(copy)));
  assert.ok(bad.some((t) => INSTRUCTION.test(t || '')), 'must-fail: the mutated module returns an admin/Try again reason and the guard sees it');
});

const checkedSections = (w) => new Set([...w.wizardSteps('mvp', { outputs: { app: true } }, { grouping: true, firstRun: true, policied: true }), ...w.NOTEBOOK_STEPS].flatMap((s) => s.sections));
const missing = (sections, need) => need.filter((n) => !sections.has(n));

test('REQ-338 Full MVP steps check app_experience and every panel they show; a wizard module without app_experience is caught', async () => {
  const url = (f) => pathToFileURL(f).href;
  const need = ['app_experience', 'app_access', 'app_features', 'app_look', 'app_owners', 'app_pages', 'app_place', 'app_storage'];
  const w = await import(url(path.join(ROOT, 'frontend/src/lib/implementWizard.js')));
  assert.deepEqual(missing(checkedSections(w), need), [], 'must-keep: the real step list checks every App section');
  for (const s of [...w.wizardSteps('mvp', { outputs: { app: true } }, { policied: true }), ...w.NOTEBOOK_STEPS]) assert.ok(s.advanced.every((a) => s.sections.includes(a)), s.id);
  const rel = 'frontend/src/lib/implementWizard.js';
  const copy = path.join(ROOT, 'frontend/src/lib', '__req338_implementWizard.js');
  fs.writeFileSync(copy, fs.readFileSync(path.join(ROOT, rel), 'utf8').replace("'app_features', 'app_experience', 'app_storage'", "'app_features', 'app_storage'"));
  try {
    const m = await import(url(copy));
    assert.deepEqual(missing(checkedSections(m), need), ['app_experience'], 'must-fail: the real wizardSteps of a module without app_experience is caught');
  } finally { fs.rmSync(copy, { force: true }); }
});

test('REQ-338 the three files the App ships are byte copies of the agent build, so the shell pin in the App matches app_shell.b64', () => {
  for (const f of ['inspire_discover.ipynb', 'inspire_generate.ipynb', 'inspire_lib.py']) {
    assert.ok(fs.readFileSync(path.join(ROOT, f)).equals(fs.readFileSync(path.join(ROOT, 'agent', 'agent', f))), `${f} in the App differs from agent/agent/${f}: run node scripts/bundle-agent-notebook.mjs`);
  }
});
