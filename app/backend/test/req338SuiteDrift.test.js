// REQ-338: the int2 suite run reported backend failures where (a) the wizard's checked sections lost app_experience and (b) a permission reason
// told the person to ask an admin. Both guards below run the real code path and carry a planted must-fail and a must-keep case.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..', '..');
const REASON_LINE = /\bwhy\s*[:=]|\binstructions\s*:/;
const INSTRUCTION = /admin|try again|check again|\bask (your|an|the|\$\{|data)|re-run/i;
const PRODUCERS = ['backend/lib/permissionError.js', 'backend/lib/sourceAccess.js', 'backend/lib/permissions.js', 'backend/lib/inspireImplement.js',
  'backend/implementRoutes.js', 'frontend/src/lib/implementWizard.js', 'frontend/src/pages/ImplementPage.jsx'];
const offenders = (rel, text) => text.split('\n').map((l, i) => (REASON_LINE.test(l) && INSTRUCTION.test(l) ? `${rel}:${i + 1}` : null)).filter(Boolean);

test('REQ-338 permission reasons: every producer is clean, a planted admin/Try again reason is caught', () => {
  for (const rel of PRODUCERS) assert.deepEqual(offenders(rel, fs.readFileSync(path.join(ROOT, rel), 'utf8')), [], rel);
  const planted = "const a = 1;\n  why: 'Inspire could not run these grants. Ask your workspace admin to run these, then click Try again.',\n";
  assert.deepEqual(offenders('planted.js', planted), ['planted.js:2'], 'must-fail: the planted reason is caught');
  assert.deepEqual(offenders('clean.js', "  why: 'Inspire reads this with your own access.',\n"), [], 'must-keep: a plain reason passes');
});

const checkedSections = (w) => new Set([...w.wizardSteps('mvp', { outputs: { app: true } }, { grouping: true, firstRun: true, policied: true }), ...w.NOTEBOOK_STEPS].flatMap((s) => s.sections));
const missing = (sections, need) => need.filter((n) => !sections.has(n));

test('REQ-338 Full MVP steps check app_experience and every panel they show; a step list without them is caught', async () => {
  const w = await import(pathToFileURL(path.join(ROOT, 'frontend/src/lib/implementWizard.js')).href);
  const need = ['app_experience', 'app_access', 'app_features', 'app_look', 'app_owners', 'app_pages', 'app_place', 'app_storage'];
  assert.deepEqual(missing(checkedSections(w), need), [], 'must-keep: the real step list checks every App section');
  const mutated = new Set([...checkedSections(w)].filter((s) => s !== 'app_experience'));
  assert.deepEqual(missing(mutated, need), ['app_experience'], 'must-fail: dropping app_experience from the checked sections is caught');
  for (const s of [...w.wizardSteps('mvp', { outputs: { app: true } }, { policied: true }), ...w.NOTEBOOK_STEPS]) assert.ok(s.advanced.every((a) => s.sections.includes(a)), s.id);
});
