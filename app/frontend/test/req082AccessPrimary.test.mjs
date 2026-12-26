// REQ-082: the App access card offers ONE primary action that fits the person's rights (grant with their permissions when they can, else see the grant).
// Must-keep: the real implementWizard.js. Must-fail: a temp copy whose rule is inverted (removed after the test).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as real from '../src/lib/implementWizard.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lib');
const READS = (canGrant) => ({ canGrant, tables: [{ table: 'main.s.orders', owner: 'owner', grants: ['GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app`'] }], app: 'app' });

function fitsRights(mod) {
  const pick = (r) => mod.appReadsChoices(r).find((c) => c.id === mod.appReadsPrimaryId(r))?.id;
  return pick(READS(true)) === 'grant' && pick(READS(false)) === 'copy' && pick(READS(undefined)) === 'copy';
}

test('REQ-082 must-keep: a person who can grant gets Grant access, anyone else gets See the grant, and the choices name one primary', () => {
  assert.ok(fitsRights(real));
  assert.equal(real.appReadsChoices(READS(true)).find((c) => c.id === real.appReadsPrimaryId(READS(true))).label, real.APP_READS_GRANT);
  assert.equal(real.appReadsChoices(READS(false)).find((c) => c.id === real.appReadsPrimaryId(READS(false))).label, 'See the grant');
});

test('REQ-082 must-fail: a planted copy with the rule inverted is caught', async () => {
  const src = fs.readFileSync(path.join(DIR, 'implementWizard.js'), 'utf8');
  const rule = "reads?.canGrant === true ? 'grant' : 'copy'";
  assert.ok(src.includes(rule));
  const tmp = path.join(DIR, 'implementWizard.req082tmp.js');
  fs.writeFileSync(tmp, src.replace(rule, "reads?.canGrant === true ? 'copy' : 'grant'"));
  try {
    assert.ok(!fitsRights(await import(pathToFileURL(tmp).href)));
  } finally { fs.rmSync(tmp, { force: true }); }
});
