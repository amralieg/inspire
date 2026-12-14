// C77-MVP-WIZARD-STALL: the walk looked for a button named "Start Use Case MVP", but that text is only the dialog title; the last step's button is "All Good, Build it Now".
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { stepToBuild } from '../mvpWizard.mjs';
import { START_MVP_LABEL, BUILD_IT_LABEL, BACK_TO_SUMMARY } from '../../../frontend/src/lib/implementWizard.js';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
// A dialog whose single button reads `first` on step 1, then `last` from step `steps` on (clicking `last` does nothing).
const wizard = (steps, first, last) => `<div role="dialog"><p>${START_MVP_LABEL}</p><button id="b" onclick="n()">${first}</button></div>
<script>let i=1;function n(){i++;if(i>=${steps}){const b=document.getElementById('b');b.textContent=${JSON.stringify(last)};b.onclick=null}}</script>`;
let browser; test.after(() => browser?.close());
async function run(html) {
  browser ||= await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage(); await page.setContent(html);
  try { return await stepToBuild(page, page.locator('[role=dialog]'), 8); } finally { await page.close(); }
}
test('the walk reaches the build button on the last step, though the dialog title says Start Use Case MVP', async () => { assert.equal(await run(wizard(3, 'Next', BUILD_IT_LABEL)), true); });
test('the title alone is not the build button', async () => { assert.equal(await run(`<div role="dialog"><p>${START_MVP_LABEL}</p></div>`), false); });
test('Back to Summary steps on like Next', async () => { assert.equal(await run(wizard(2, BACK_TO_SUMMARY, BUILD_IT_LABEL)), true); });
