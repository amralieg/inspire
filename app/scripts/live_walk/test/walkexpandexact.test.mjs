import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { schemaExpandName } from '../walkpick.mjs';
// CatalogGrid rows: aria-label = "Expand <catalog>.<schema>". Two schemas ending in the walk schema name must not make the locator ambiguous (q175r2 W03_data strict mode violation).
const btn = (fq) => `<button aria-label="Expand ${fq}">${fq}</button>`;
const html = btn('cat.sales') + btn('cat.presales');
const spec = (fn) => ({ expect: fn });
test.after(closeBrowser);
test('old unanchored regex is ambiguous (the failure)', async () => {
  await assert.rejects(expectOn(spec((p) => p.getByRole('button', { name: new RegExp('Expand .*sales$') }).click({ timeout: 2000 })), html), /strict mode violation/);
});
test('schemaExpandName resolves to exactly one button', async () => {
  assert.equal(await expectOn(spec((p) => p.getByRole('button', { name: schemaExpandName('cat', 'sales'), exact: true }).count()), html), 1);
});
