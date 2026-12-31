import test from 'node:test'; import assert from 'node:assert/strict';
import { launch, closeBrowser } from './dryRun.mjs'; import { spec } from '../walk1540.mjs'; import { spec as theme } from '../walk1559.mjs';
const load = "document.getElementById('w').innerHTML=document.getElementById('t').innerHTML";
const tail = `<div id="w"></div><template id="t"><button onclick="window.k=(window.k||0)+1;if(window.k>=3)document.getElementById('s').innerHTML='<div data-mvp-value><p data-value-big-number>$1M</p></div>'">Next</button><div id="s"></div></template>`;
const warned = (uc) => `<div data-use-case-pane><h2>${uc}</h2><span>Warnings</span><button onclick="document.getElementById('d${uc}').hidden=false">Add or change features (0)</button></div><div role="dialog" aria-label="Add or change features: ${uc}" id="d${uc}" hidden><button onclick="${load}">Need more than words? Open all settings</button><button>Close</button></div>`;
const failed = (uc) => `<div data-use-case-pane><h2>${uc}</h2><span>Failed</span><button>Add or change features (0)</button><button onclick="${load}">Change choices and build again</button></div>`;
const nav = '<nav><button aria-current="true">x</button><button>y</button></nav>';
const sibling = `${nav}<div data-use-case-pane><h2>x</h2></div><div><button data-build-custom="8" onclick="${load}">Build custom</button></div>${warned('y')}${failed('y')}${tail}`;
const review = '<button>Next</button><div data-use-case-row><input type="checkbox" aria-label="Select x"></div>';
test.after(closeBrowser);
const run = async (html) => { const page = await (await (await launch()).newContext()).newPage(); page.setDefaultTimeout(1500); await page.setContent(html); try { await spec.steps(page, { session: '1', uc: 'x', 'uc-id': '7' }); return true; } catch { return false; } finally { await page.close(); } };
test('REQ-1540: the walk opens the build wizard of the use case, not the Review drawer', () => {
  assert.equal(spec.route({ session: '5', uc: 'Title', 'uc-id': '7' }), '/#/build/5/7');
  assert.ok(spec.needs.includes('uc-id')); assert.deepEqual(theme.needs, spec.needs); assert.equal(theme.route({ session: '5', 'uc-id': '7' }), '/#/build/5/7');
});
test('REQ-1540: a ready_with_warnings use case opens its wizard from Add or change features, Open all settings, then Next until the big number', async () => { assert.equal(await run(`${nav}${warned('x')}${tail}`), true); });
test('REQ-1540: a failed use case opens its wizard from Change choices, then Next until the big number', async () => { assert.equal(await run(`${nav}${failed('x')}${tail}`), true); });
test('REQ-1540: a page with no value panel still fails', async () => { assert.equal(await run(review), false); });
test('REQ-1540: another use case\'s Build custom or Change choices is never used', async () => { assert.equal(await run(sibling), false); });
