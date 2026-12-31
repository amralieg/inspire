import test from 'node:test'; import assert from 'node:assert/strict';
import { launch, closeBrowser } from './dryRun.mjs'; import { spec } from '../walk1540.mjs'; import { spec as theme } from '../walk1559.mjs';
const wizard = (uc) => `<div data-use-case-pane><h2>${uc}</h2><button onclick="document.getElementById('w').innerHTML=document.getElementById('t').innerHTML">Change choices</button></div><div id="w"></div><template id="t"><button onclick="window.k=(window.k||0)+1;if(window.k>=3)document.getElementById('s').innerHTML='<div data-mvp-value><p data-value-big-number>$1M</p></div>'">Next</button><div id="s"></div></template>`;
const open = `<nav><button aria-current="true">x</button><button>y</button></nav>${wizard('x')}`;
const sibling = `<div><button data-build-custom="8" onclick="document.getElementById('w').innerHTML=document.getElementById('t').innerHTML">Build custom</button></div>${wizard('y')}`;
const review = '<button>Next</button><div data-use-case-row><input type="checkbox" aria-label="Select x"></div>';
test.after(closeBrowser);
const run = async (html) => { const page = await (await (await launch()).newContext()).newPage(); page.setDefaultTimeout(1500); await page.setContent(html); try { await spec.steps(page, { session: '1', uc: 'x', 'uc-id': '7' }); return true; } catch { return false; } finally { await page.close(); } };
test('REQ-1540: the walk opens the build wizard of the use case, not the Review drawer', () => {
  assert.equal(spec.route({ session: '5', uc: 'Title', 'uc-id': '7' }), '/#/build/5/7');
  assert.ok(spec.needs.includes('uc-id')); assert.deepEqual(theme.needs, spec.needs); assert.equal(theme.route({ session: '5', 'uc-id': '7' }), '/#/build/5/7');
});
test('REQ-1540: a built use case opens its wizard from Change choices and Next is pressed until the value panel shows its big number', async () => { assert.equal(await run(open), true); });
test('REQ-1540: a page with no value panel still fails', async () => { assert.equal(await run(review), false); });
test('REQ-1540: another use case\'s Build custom or Change choices is never used', async () => { assert.equal(await run(sibling), false); });
