// REQ-009 (c139g17): What to deliver and Where it lives are separate wizard steps, deliver first.
// Runs the real wizardSteps(); the must-fail case runs a planted mutation of implementWizard.js (placement folded into the deliver step) through the same predicate.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const REAL = new URL('../../src/lib/implementWizard.js', import.meta.url);
const SRC = fs.readFileSync(REAL, 'utf8');

async function load(src, tag) {
  if (src === SRC) return import(REAL.href);
  const copy = new URL(`../../src/lib/_c139g17_${tag}.js`, import.meta.url);
  fs.writeFileSync(copy, src);
  try { return await import(copy.href); } finally { fs.unlinkSync(copy); }
}

function split(mod) {
  const base = mod.defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
  const spec = { ...base, outputs: { ...base.outputs, app: true, app_placement: 'domain', merge: {} } };
  const steps = mod.wizardSteps('mvp', spec, { ...mod.NO_SCOPE_STEPS, build: mod.BUILD_ADVANCED });
  const d = steps.findIndex((s) => s.label === 'What to deliver');
  const w = steps.findIndex((s) => s.label === 'Where it lives');
  if (d < 0 || w <= d || steps[d].id === steps[w].id) return false;
  return !steps[d].sections.includes('app_place') && steps[w].sections.includes('app_place');
}

test('REQ-009 must-keep: the real wizard has What to deliver before Where it lives, placement asked only on the second', async () => {
  assert.equal(split(await load(SRC, 'real')), true);
});

test('REQ-009 must-fail: a wizard that folds placement into What to deliver is caught', async () => {
  const folded = SRC.replace("sections: ['use_it', 'app_owners', 'alert'], advanced: ['app_owners', 'alert'], panels: ['delivery']", "sections: ['use_it', 'app_place', 'app_owners', 'alert'], advanced: ['app_owners', 'alert'], panels: ['delivery']");
  assert.notEqual(folded, SRC);
  assert.equal(split(await load(folded, 'folded')), false);
  const merged = SRC.replace("label: WHERE_LABEL", "label: DELIVERY_LABEL");
  assert.notEqual(merged, SRC);
  assert.equal(split(await load(merged, 'merged')), false, 'one label for both steps is caught');
});
