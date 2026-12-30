import test from 'node:test'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { expandSchema } from '../expandSchema.mjs';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
// REQ-070 R04 (walk070j): the schema Expand button is `Expand <cat>.<schema>`; a schema missing from the tree fails at once with a clear message.
const html = `<button aria-label="Expand cat.sch_a" onclick="window.opened='sch_a'">x</button><button aria-label="Expand cat.sch_ab" onclick="window.opened='sch_ab'">x</button>`;
test('expandSchema clicks the exact schema, not a name that merely ends alike or contains it', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await b.newPage(); await page.setContent(html);
    await expandSchema(page, 'cat', 'sch_a', 3000);
    assert.equal(await page.evaluate(() => window.opened), 'sch_a');
  } finally { await b.close(); }
});
test('expandSchema names the missing schema instead of a click timeout', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await b.newPage(); await page.setContent(html);
    await assert.rejects(expandSchema(page, 'cat', 'gone', 1500), /schema not in the catalog tree: cat\.gone/);
  } finally { await b.close(); }
});
