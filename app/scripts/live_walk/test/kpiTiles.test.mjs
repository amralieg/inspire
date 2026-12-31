import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { kpiTiles, KPI_READY } from '../kpiTiles.mjs';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
const read = async (html) => { const b = await chromium.launch({ args: ['--no-sandbox'] }); try { const p = await b.newPage(); await p.setContent(html); return [await p.locator(KPI_READY).first().waitFor({ timeout: 2000 }).then(() => true, () => false), await kpiTiles(p)]; } finally { await b.close(); } };
test('a page whose KPI is only the head KPI still yields its tile', async () => {
  const [ready, tiles] = await read('<p data-head-kpi=""><span>Revenue outlook</span> <b>$621.3K</b></p>');
  assert.equal(ready, true);
  assert.deepEqual(tiles, [{ label: 'Revenue outlook', value: '$621.3K' }]);
});
test('KPI strip tiles come first, then the head KPI', async () => {
  const [, tiles] = await read('<p data-head-kpi=""><span>Revenue</span> <b>$1</b></p><section class="kpis"><div class="kpi"><span class="kpi-l">Cost</span><div class="kpi-v">$2</div></div></section>');
  assert.deepEqual(tiles.map((t) => t.label), ['Cost', 'Revenue']);
});
