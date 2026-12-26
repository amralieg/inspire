// REQ-387 (PRESENT): Inspire's own tables and views are never offered as the person's data. A planted copy of the rule with the pattern broken is caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isInspireOwnName } from '../src/lib/inspireOwnObjects.js';

const OWN = ['main.s.__inspire_usecases', 'main.s._inspire_x_results', 'main.s._ailogs', 'main.s.t__a__implement_scope', 'main.s.t__a__implement_scope__candidate__v3', 'main._inspire_biz_uc.u1_results'];
const MINE = ['main.s.customer_scope', 'main.s.orders', 'main._inspire.plain_table', 'main.s.bakehouse__sales_transactions'];
const check = (rule) => OWN.filter((n) => !rule(n)).concat(MINE.filter((n) => rule(n)));

test('REQ-387: the real rule hides every Inspire object and keeps the person tables (must-keep)', () => {
  assert.deepEqual(check(isInspireOwnName), []);
});

test('REQ-387: a copy of the rule with the table pattern broken lists Inspire objects, and the check reports them (planted must-fail)', async () => {
  const src = fileURLToPath(new URL('../src/lib/inspireOwnObjects.js', import.meta.url));
  const RULE = "'^__?inspire_|^_ailogs$|__implement_scope(__candidate)?(__v[0-9]+)?$'";
  const text = readFileSync(src, 'utf8').replace(RULE, () => "'^never$'");
  assert.notEqual(text, readFileSync(src, 'utf8'));
  const file = join(mkdtempSync(join(tmpdir(), 'req387-')), 'rule.mjs');
  writeFileSync(file, text);
  const broken = await import(pathToFileURL(file).href);
  assert.ok(check(broken.isInspireOwnName).length > 0);
});
