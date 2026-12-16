// C93-GENAPP-ROWS0: a generated App opens in Genie full-screen; the row walk must switch to Screen before it counts rows (fails without openScreen).
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { openScreen } from '../openScreen.mjs';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
const app = (genieFirst) => `<button data-mode="screen" aria-pressed="${!genieFirst}" onclick="show()">Screen</button><button data-mode="genie" aria-pressed="${genieFirst}">Genie</button>
<div id="genie" style="display:${genieFirst ? 'block' : 'none'}">Ask Genie</div><table id="t" style="display:${genieFirst ? 'none' : 'table'}"><tbody><tr><td>LEA-1</td></tr></tbody></table>
<script>function show(){document.getElementById('genie').style.display='none';document.getElementById('t').style.display='table';document.querySelector('[data-mode=screen]').setAttribute('aria-pressed','true');}</script>`;
const rowsAfter = async (html, fn) => { const b = await chromium.launch({ args: ['--no-sandbox'] }); try { const p = await b.newPage(); await p.setContent(html); await fn(p); return await p.locator('tbody tr:visible').count(); } finally { await b.close(); } };
test('Genie-first App shows 0 rows until openScreen switches to Screen', async () => {
  assert.equal(await rowsAfter(app(true), async () => {}), 0);
  assert.equal(await rowsAfter(app(true), (p) => openScreen(p)), 1);
});
test('openScreen is a no-op on the Screen view and on a page with no mode switch', async () => {
  assert.equal(await rowsAfter(app(false), (p) => openScreen(p)), 1);
  const b = await chromium.launch({ args: ['--no-sandbox'] }); try { const p = await b.newPage(); await p.setContent('<p>x</p>'); assert.equal(await openScreen(p), false); } finally { await b.close(); }
});
test('EMPTY_STATE ignores the bare word empty and matches real empty-state text', async () => {
  const { EMPTY_STATE } = await import('../openScreen.mjs');
  assert.equal(EMPTY_STATE.test('Region (empty) Leads to recover 42'), false);
  assert.equal(EMPTY_STATE.test('No records yet'), true);
  assert.equal(EMPTY_STATE.test('Nothing to show'), true);
});
