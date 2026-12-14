// C70-READREFUSAL-WORDING / C72-GENAPP-NODECISION: dry-run of the R02 wording check and the mvp.mjs R01 path (no browser needed).
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { readFileSync } from 'node:fs';
import { classifyRefusal } from '../mvpWizard.mjs';
test('R02 wording: person-side refusal passes, App-side or missing fails', () => {
  assert.equal(classifyRefusal("You can't read 2 source tables; ask the owner for SELECT").pass, true);
  assert.equal(classifyRefusal("The App can't read 2 source tables").pass, false);
  assert.equal(classifyRefusal('Everything fine').pass, false);
});
test('mvp.mjs parses and has the --r01 and --expect-refusal paths', () => {
  const f = new URL('../mvp.mjs', import.meta.url).pathname; execFileSync('node', ['--check', f]);
  const s = readFileSync(f, 'utf8'); assert.ok(s.includes('if (a.r01)') && s.includes("a['expect-refusal']"));
});
