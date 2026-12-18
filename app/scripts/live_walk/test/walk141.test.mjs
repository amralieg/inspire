// REQ-141: the walk reads the Value at stake dialog that opens over the Build wizard dialog (two dialogs on screen), not the wizard dialog beneath.
import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk141.mjs';
const wizard = '<div role="dialog" style="position:absolute;left:0;top:0;width:1200px;height:700px"><p>Step 4 of 4</p><section data-mvp-value><button>Edit</button></section></div>';
const stake = (inner) => `<div role="dialog" style="position:absolute;left:20px;top:20px;width:1100px;height:600px"><ol aria-label="Money decisions"><li data-money-current><div data-money-part="rule" style="position:relative;height:300px">${inner}</div></li></ol></div>`;
const body = '<div data-money-choices style="position:absolute;left:10px;top:10px;width:300px"><label><input type="radio" style="position:absolute;left:10px">Computed</label><label><input type="radio" style="position:absolute;left:10px;top:30px">Own figure</label></div>'
  + '<div data-money-details style="position:absolute;left:320px;top:10px;width:700px">Currency USD. The amount is the claim total.</div><textarea aria-label="Describe it" style="position:absolute;left:320px;top:120px;width:500px;height:80px"></textarea>';
dryRunSuite(test, assert, spec, wizard + stake(body), [
  ['the Value at stake dialog never opens', wizard],
  ['the details panel is empty', wizard + stake(body.replace('Currency USD. The amount is the claim total.', ''))],
  ['there is no description box', wizard + stake(body.replace(/<textarea.*<\/textarea>/, ''))],
], { session: '1' });

import { launch } from './dryRun.mjs';
for (const [label, btn] of [['empty state "+ Calculate value at stake"', '<button data-value-calculate><span>+</span><span>Calculate value</span><span>at stake</span></button>'], ['saved value "Edit"', '<button>Edit</button>']]) {
  test(`REQ-141: steps() opens the Value at stake dialog from the ${label} button`, async () => {
    const page = await (await (await launch()).newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    page.setDefaultTimeout(1500);
    const html = `<button>Build MVP</button><input type="checkbox" aria-label="Select A"><div role="dialog"><section data-mvp-value>${btn}</section></div><div id="o"></div>`
      + `<script>document.querySelector('[data-mvp-value] button').onclick=()=>{document.getElementById('o').innerHTML='<div role="dialog"><div data-money-part="rule">x</div></div>'}</script>`;
    await page.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><body>${html}</body>` }));
    await page.goto('http://fixture.test/');
    try { await spec.steps(page, { session: '1' }); assert.equal(await page.locator('[data-money-part]').count(), 1); } finally { await page.close(); }
  });
}

test('REQ-141: steps() clicks Next inside the Value at stake dialog until the money decisions show (they start on step 3, not step 1)', async () => {
  const page = await (await (await launch()).newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  page.setDefaultTimeout(1500);
  const html = '<button>Build MVP</button><input type="checkbox" aria-label="Select A"><div role="dialog"><section data-mvp-value><button>Edit</button></section></div><div id="o"></div>'
    + `<script>document.querySelector('[data-mvp-value] button').onclick=()=>{let n=1;const o=document.getElementById('o');const draw=()=>{o.innerHTML='<div role="dialog"><p>Step '+n+'</p>'+(n>=3?'<div data-money-part="rule">x</div>':'')+'<button id="nx">Next</button></div>';document.getElementById('nx').onclick=()=>{n++;draw()}};draw()}</script>`;
  await page.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><body>${html}</body>` }));
  await page.goto('http://fixture.test/');
  try { await spec.steps(page, { session: '1' }); assert.equal(await page.locator('[data-money-part]').count(), 1); } finally { await page.close(); }
});

test('REQ-141: steps() opens "How the MVP measures it" and picks Edit: the money decisions live there on the dialog\'s Data step, behind Keep/Edit', async () => {
  const page = await (await (await launch()).newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  page.setDefaultTimeout(1500);
  const html = '<button>Build MVP</button><input type="checkbox" aria-label="Select A"><div role="dialog"><section data-mvp-value><button>Edit</button></section></div><div id="o"></div>'
    + `<script>document.querySelector('[data-mvp-value] button').onclick=()=>{document.getElementById('o').innerHTML='<div role="dialog"><p>Step 1 of 8 Data</p><details data-measure-settings><summary>How the MVP measures it</summary><div role="radiogroup" aria-label="Keep or edit the measure settings"><button role="radio" aria-checked="true">Keep</button><button role="radio" aria-checked="false" id="ed">Edit</button></div><div id="ed-box"></div></details><button>Next</button></div>';document.getElementById('ed').onclick=()=>{document.getElementById('ed-box').innerHTML='<div data-measure-editor><div data-money-part="rule">x</div></div>'}}</script>`;
  await page.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><body>${html}</body>` }));
  await page.goto('http://fixture.test/');
  try { await spec.steps(page, { session: '1' }); assert.equal(await page.locator('[data-money-part]').count(), 1); } finally { await page.close(); }
});
