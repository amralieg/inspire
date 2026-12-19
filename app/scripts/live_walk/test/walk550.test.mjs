import test from 'node:test'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spec } from '../walk550.mjs';
// REQ-550: a row valued by Discover opens the Edit value SUMMARY (no Steps, no Next); the walk must press Recalculate to reach the wizard's Over time and cost page.
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
const html = () => `<label><input type=checkbox aria-label="Select Case A"></label><button onclick="o()">Edit value</button>
<div role=dialog id=d hidden><div id=sum><button id=rc>Recalculate</button></div></div>
<script>function o(){d.hidden=false} rc.onclick=()=>{d.innerHTML='<ol aria-label="Steps"><li>1 Data</li></ol><div data-wizard-body style="height:300px"><div data-wizard-page="economics:ramp" style="height:200px">ramp</div></div><button>Next</button>'}</script>`;
test('REQ-550: steps presses Recalculate on the summary and reaches the ramp page', async () => {
  const b = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    page.setDefaultTimeout(2000);
    await page.setContent(html());
    await spec.steps(page, {});
    assert.equal(await page.locator('[data-wizard-page="economics:ramp"]').count(), 1);
  } finally { await b.close(); }
});
