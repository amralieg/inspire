import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tablesProblem } from '../tablesGuard.mjs';
test('one table is refused, two are accepted', () => {
  assert.match(tablesProblem(['c.s.a']), /at least 2 tables/);
  assert.equal(tablesProblem(['c.s.a', 'c.s.b']), '');
});
test('the journey W03 row refuses a one-table scope before ticking', () => {
  const src = readFileSync(new URL('../journey.mjs', import.meta.url), 'utf8');
  assert.match(src, /tablesProblem\(TABLES\)/);
});
test('an --unreadable table does not count toward the two Classify needs (w05links3: 2 tables, 1 unreadable, Next disabled 600 s)', () => {
  assert.match(tablesProblem(['c.s.a', 'x.s.b'], 'x.s.b'), /at least 2 tables that are readable/);
  assert.equal(tablesProblem(['c.s.a', 'c.s.b', 'x.s.b'], 'x.s.b'), '');
});
test('a short --unreadable name is skipped by the guard as it is by the Data step tick (walkpick.tablesToTick), so the 600 s wait cannot come back', () => {
  assert.match(tablesProblem(['c.s.a', 'x.s.b'], 'b'), /at least 2 tables that are readable/);
  assert.equal(tablesProblem(['c.s.a', 'c.s.c', 'x.s.b'], 'b'), '');
});
test('C93-INSTALL-NOREADGRANT: a Data step that shows "go/inspire cannot read this yet" fails W03 with the install fix, not a 20 s tick timeout', async () => {
  const { appCannotReadProblem } = await import('../tablesGuard.mjs');
  assert.equal(appCannotReadProblem('c', 's', 'Tables 3 selected'), '');
  const why = appCannotReadProblem('c', 's', 'c.s go/inspire cannot read this yet · Let go/inspire read');
  assert.match(why, /App service principal cannot read c\.s/);
  assert.match(why, /not the install catalog/);
  const src = readFileSync(new URL('../journey.mjs', import.meta.url), 'utf8');
  assert.match(src, /appCannotReadProblem\(CAT, SCH, await text\(page\)\)/);
});
