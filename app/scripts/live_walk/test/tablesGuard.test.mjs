import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tablesProblem, pickTablesTitle } from '../tablesGuard.mjs';
test('one table is refused, two are accepted', () => {
  assert.match(tablesProblem(['c.s.a']), /at least 2 tables/);
  assert.equal(tablesProblem(['c.s.a', 'c.s.b']), '');
});
test('REQ-171: a bare table name (no catalog.schema) is refused up front; the Data step waited 120 s for "Expand <table name>" (q171r9 run 344760841143242)', () => {
  assert.match(tablesProblem(['shop_customers', 'shop_products']), /catalog\.schema\.table/);
  assert.equal(tablesProblem(['c.s.shop_customers', 'c.s.shop_products']), '');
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
test('C93-INSTALL-NOREADGRANT review4: only the walk\'s own CAT.SCH and TABLES rows can fail W03', async () => {
  const { appCannotReadProblem, scopedGridText } = await import('../tablesGuard.mjs');
  const amber = 'go/inspire cannot read this yet · Let go/inspire read';
  const tables = ['c.s.a', 'c.s.b'];
  const run = (rows) => appCannotReadProblem('c', 's', scopedGridText(rows, 'c', 's', tables, ''));
  const fine = [{ name: 'c', text: 'c\tAccessible' }, { name: 'c.s', text: 's\tAccessible' }, { name: 'c.s.a', text: 'a\tAccessible' }, { name: 'c.s.b', text: 'b\tAccessible' }];
  assert.equal(run(fine), '');
  assert.equal(run([...fine, { name: 'other', text: `other\t${amber}` }]), ''); // another amber catalog, the walk's rows are fine: passes
  assert.equal(run([...fine, { name: 'other.s', text: `s\t${amber}` }, { name: 'c.s.z', text: `z\t${amber}` }]), ''); // same schema name elsewhere, a table the walk does not use
  assert.match(run([{ name: 'c', text: `c\t${amber}` }, ...fine.slice(1)]), /cannot read c\.s/); // the walk's own catalog is amber: fails
  assert.match(run([...fine.slice(0, 3), { name: 'c.s.b', text: `b\t${amber}` }]), /cannot read c\.s/); // one of the walk's tables is amber: fails
  const src = readFileSync(new URL('../journey.mjs', import.meta.url), 'utf8');
  assert.match(src, /scopedGridText\(await gridRows\(pg\), CAT, SCH, TABLES\)/);
});
test('--tables with short names (a.b.c,orders,events) is refused by name, not a 20 s click timeout (c104w72r3)', () => {
  assert.match(tablesProblem(['c.s.customers', 'orders', 'events']), /full catalog\.schema\.table names; not full: orders, events/);
  assert.equal(tablesProblem(['c.s.a', 'c.s.b']), '');
});
test('REQ-1169: the W03 row title counts the tables the walk ticks, never a hardcoded number', () => {
  assert.equal(pickTablesTitle(['c.s.a', 'c.s.b']), 'Wizard: Data step, Let me choose, pick 2 tables');
  assert.equal(pickTablesTitle(['c.s.a', 'c.s.b', 'c.s.c', 'c.s.d', 'c.s.e', 'c.s.f']), 'Wizard: Data step, Let me choose, pick 6 tables');
  assert.equal(pickTablesTitle(['c.s.a']), 'Wizard: Data step, Let me choose, pick 1 table');
  for (const f of ['journey.mjs', 'walk125.mjs']) assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /pick 4 tables/);
});

test('REQ-387: a fixture in an _inspire_* schema is refused before the 20 s schema-row click timeout (c104w19r1)', () => {
  assert.match(tablesProblem(['c._inspire_fixture_x.a', 'c._inspire_fixture_x.b']), /schema named _inspire_\*/);
  assert.equal(tablesProblem(['c._inspire.a', 'c._inspire.b']), '');
  assert.equal(tablesProblem(['c.plain.a', 'c.plain.b']), '');
});
