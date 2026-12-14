// C77-WALK-PLAN-ONE-RUN: journey.mjs Review step ticks every planned run by default; --plan first keeps the old one-run behaviour.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { choosePlanRuns } from '../planRuns.mjs';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
// Fixture mirrors RunsPlanStep: 4 runs all selected; Select all / Deselect all buttons.
const html = `<button id=sa>Select all</button><button id=da>Deselect all</button>${['A', 'B', 'C', 'D'].map((d) => `<input type=checkbox checked aria-label="Run ${d}">`).join('')}
<script>document.getElementById('da').onclick=()=>document.querySelectorAll('input').forEach(i=>i.checked=false);document.getElementById('sa').onclick=()=>document.querySelectorAll('input').forEach(i=>i.checked=true);</script>`;
let browser; test.after(() => browser?.close());
async function run(plan, pre) {
  browser ||= await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage(); page.setDefaultTimeout(1500);
  await page.setContent(html); if (pre) await page.evaluate(pre);
  try { return await choosePlanRuns(page, plan); } finally { await page.close(); }
}
test('default plan keeps all 4 planned runs ticked (was 1 of 4)', async () => assert.deepEqual(await run(undefined), { ticked: 4, planned: 4 }));
test('default plan re-ticks runs that were unticked', async () => assert.deepEqual(await run(undefined, "document.querySelector('input').checked=false"), { ticked: 4, planned: 4 }));
test('--plan first keeps only run 1', async () => assert.deepEqual(await run('first'), { ticked: 1, planned: 4 }));
