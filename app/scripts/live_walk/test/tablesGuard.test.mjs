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
test('REQ-512 walk: W03 expands a catalog or schema only when collapsed (an already-open tree showed "Collapse X" and the Expand click timed out 20 s)', async () => {
  const { expandIfCollapsed } = await import('../tablesGuard.mjs');
  const mk = (labels) => { const clicks = []; const page = { getByRole: (_r, { name, exact }) => { const match = (l) => (exact ? l === name : name.test(l)); const loc = (list) => ({ count: async () => list.filter(match).length, click: async () => { clicks.push(list.find(match)); }, first() { return this; }, or(o) { return { waitFor: async () => { if (!(list.some(match) || o.__has)) throw new Error('none'); } }; }, __has: list.some(match) }); return loc(labels); } }; return { page, clicks }; };
  const open = mk(['Collapse c', 'Collapse c.s']); await expandIfCollapsed(open.page, 'c'); assert.deepEqual(open.clicks, []);
  const shut = mk(['Expand c']); await expandIfCollapsed(shut.page, 'c'); assert.deepEqual(shut.clicks, ['Expand c']);
  const src = readFileSync(new URL('../journey.mjs', import.meta.url), 'utf8');
  assert.match(src, /expandIfCollapsed\(page, CAT/); assert.doesNotMatch(src, /name: `Expand \$\{CAT\}`/);
});
test('REQ-512 walk: a missing Expand/Collapse button fails with the node name and the tree buttons the DOM holds (not a bare locator.waitFor timeout)', async () => {
  const { expandIfCollapsed } = await import('../tablesGuard.mjs');
  const loc = { count: async () => 0, first() { return this; }, or() { return { waitFor: async () => { throw new Error('locator.waitFor: Timeout 5ms exceeded.\n  - waiting'); } }; } };
  const page = { getByRole: () => loc, locator: () => ({ evaluateAll: async () => ['Expand other_src', 'Collapse c [aria-hidden]'] }) };
  await assert.rejects(() => expandIfCollapsed(page, 'c', { timeout: 5 }), (e) => /no Expand or Collapse button for c after/.test(e.message) && /Collapse c \[aria-hidden\]/.test(e.message) && !/\n/.test(e.message));
});
test('c104w91r8: an unqualified table name is refused by name (orders read as a catalog waited 120 s for Expand orders)', () => {
  assert.match(tablesProblem(['c.s.customers', 'orders', 'products']), /not qualified: orders, products/);
  assert.equal(tablesProblem(['c.s.customers', 'c.s.orders']), '');
});
