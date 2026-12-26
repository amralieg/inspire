import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIB = join(dirname(fileURLToPath(import.meta.url)), '../src/lib');
let n = 0;
async function planted(file, from, to) {
  const src = readFileSync(join(LIB, file), 'utf8');
  assert.ok(src.includes(from), `mutation target present in ${file}`);
  const name = `__planted_c140b20_${n++}_${file.replace('.js', '.mjs')}`;
  const path = join(LIB, name);
  writeFileSync(path, src.replace(from, to));
  try { return await import(`${path}?v=${n}`); } finally { rmSync(path, { force: true }); }
}
const real = async (file) => import(join(LIB, file));
const hasPending = (mod) => {
  mod.markBuildPending('uc-c140', { name: 'N', version: 1 }, 1000);
  return mod.withPendingBuilds([], 2000).some((r) => r.use_case_id === 'uc-c140' && r.status === 'queued');
};

test('REQ-323: a submitted build shows queued at once (real keeps, planted without the placeholder is caught)', async () => {
  assert.equal(hasPending(await real('implementControl.js')), true);
  const bad = await planted('implementControl.js', 'export function withPendingBuilds(latest, now = Date.now()) {', 'export function withPendingBuilds(latest, now = Date.now()) { return latest;');
  assert.equal(hasPending(bad), false);
});

test('REQ-324: the Review wait names the checks and the seconds (real keeps, planted bare wait is caught)', async () => {
  const text = (await real('implementWizard.js')).accessCheckingText(7);
  assert.match(text, /source tables.*App's access.*7 s so far/);
  const bad = await planted('implementWizard.js', "return `Checking the source tables, where results go and the App's access, ${seconds} s so far`;", "return 'Checking access…';");
  assert.doesNotMatch(bad.accessCheckingText(7), /source tables/);
});

const withApp = (mod) => mod.defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });

test('D-GENIE322: Genie Agent is ticked with the App, the card says why, and the person may untick (real keeps, planted default-off is caught)', async () => {
  const mod = await real('implementWizard.js');
  const spec = withApp(mod);
  assert.equal(spec.outputs.app, true);
  assert.equal(spec.outputs.genie_space, true);
  assert.match(mod.APP_CARD.blurb, /Genie Agent that answers Ask/);
  assert.equal(mod.withOutput(spec, 'genie_space', false, {}).outputs.genie_space, false);
  const bad = await planted('implementWizard.js', '      genie_space: true,\n      app: true,', '      genie_space: false,\n      app: true,');
  assert.equal(withApp(bad).outputs.genie_space, false);
  const mute = await planted('implementWizard.js', 'and the Genie Agent that answers Ask.', 'and more.');
  assert.doesNotMatch(mute.APP_CARD.blurb, /Genie Agent/);
});
