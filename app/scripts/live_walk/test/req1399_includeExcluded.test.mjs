// REQ-1399: the Classify walk step includes the walk's tables that the classifier left in Excluded (Include selected), so Next enables.
import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { includeExcluded as real } from '../nextGate.mjs';

// A fake Excluded list: `present` are the fqns shown as [data-tree-item]; ticking sets `ticked`, Include selected moves them to `included`.
function fakePage(present) {
  const s = { ticked: [], included: [], selectors: [] };
  const list = {
    locator: (sel) => { s.selectors.push(sel); const fqn = /"(.*)"/.exec(sel)[1];
      return { count: async () => (present.includes(fqn) ? 1 : 0), getByRole: () => ({ check: async () => { s.ticked.push(fqn); } }) }; },
    getByRole: (role, o) => ({ click: async () => { assert.equal(role, 'button'); assert.equal(o.name, 'Include selected'); s.included.push(...s.ticked); s.ticked = []; } }),
  };
  return { s, page: { locator: (sel) => { assert.equal(sel, '[data-tree-list=out]'); return list; } } };
}
async function planted() { // a temp copy of the real module with the Include selected press removed
  const src = readFileSync(new URL('../nextGate.mjs', import.meta.url), 'utf8').replace(/if \(moved\.length\) await list\.getByRole\([^\n]*\n/, '');
  const f = join(mkdtempSync(join(tmpdir(), 'req1399-')), 'nextGate.mjs'); writeFileSync(f, src);
  return (await import(pathToFileURL(f).href)).includeExcluded;
}
const TABLES = ['dev_c.dev_s.a', 'dev_c.dev_s.b'];
async function scenario(fn) {
  const { s, page } = fakePage(['dev_c.dev_s.a', 'dev_c.dev_s.b']); const moved = await fn(page, TABLES);
  return { moved, s };
}
test('REQ-1399 must-keep: excluded walk tables are ticked and Include selected is pressed', async () => {
  const { moved, s } = await scenario(real);
  assert.deepEqual(moved, TABLES); assert.deepEqual(s.included, TABLES);
});
test('REQ-1399 must-keep: a table not in Excluded falls back to its excluded schema, then catalog; none present presses nothing', async () => {
  const a = fakePage(['dev_c.dev_s']); assert.deepEqual(await real(a.page, TABLES), ['dev_c.dev_s', 'dev_c.dev_s']);
  const b = fakePage([]); assert.deepEqual(await real(b.page, TABLES), []); assert.deepEqual(b.s.included, []);
});
test('REQ-1399 must-fail: a copy that never presses Include selected leaves the tables excluded (the harness failure)', async () => {
  const { s } = await scenario(await planted());
  assert.deepEqual(s.included, [], 'planted copy includes nothing');
  assert.notDeepEqual(s.included, TABLES);
});
