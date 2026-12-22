import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { accessVerdictOf } from '../src/lib/implementWizard.js';

// REQ-042 (PRESENT): "Check again" shows the current state, not the stale refusal: while the App cannot read a source the verdict is
// refused; once the re-read finds the grant (unread cleared, a fresh preflight answer) it is ok. The must-fail case runs the same check on
// a temp copy of the real module whose refusal never clears; the must-keep case runs it on the real module.
const LIB = new URL('../src/lib/', import.meta.url);
const UNREAD = { text: 'The App cannot read main.s.orders.', tables: ['main.s.orders'] };
const OK = { checks: { sources: { ok: true } } };

function check(verdictOf) {
  assert.equal(verdictOf({ preflight: OK, unread: UNREAD }), 'refused', 'a refusal holds while the App cannot read');
  assert.equal(verdictOf({ preflight: OK, unread: null }), 'ok', 'after Check again finds the grant the refusal is gone');
  assert.equal(verdictOf({ preflight: OK, busy: true, unread: null }), 'pending', 'while the re-check runs no stale verdict shows');
}

async function plantedVerdict() {
  const real = readFileSync(new URL('implementWizard.js', LIB), 'utf8');
  const absolute = real.replace(/(from\s+|import\s+)'(\.{1,2}\/[^']+)'/g, (_m, lead, spec) => `${lead}'${new URL(spec, LIB).href}'`);
  const broken = absolute.replace("if (unread && !(unread.tables", "if (true || unread && !(unread.tables");
  assert.notEqual(broken, absolute, 'the planted copy must differ from the real module');
  const file = join(mkdtempSync(join(tmpdir(), 'req042-')), 'implementWizard.js');
  writeFileSync(file, broken);
  return (await import(pathToFileURL(file).href)).accessVerdictOf;
}

test('REQ-042 must-fail: a verdict that keeps the stale refusal after the grant is caught', async () => {
  const planted = await plantedVerdict();
  assert.throws(() => check(planted), assert.AssertionError);
});

test('REQ-042 must-keep: the real verdict clears the refusal once the re-read finds access', () => {
  check(accessVerdictOf);
});
