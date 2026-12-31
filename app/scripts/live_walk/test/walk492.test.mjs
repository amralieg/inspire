import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, closeBrowser } from './dryRun.mjs'; import { spec } from '../walk492.mjs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
const dlg = (g) => `<div role="dialog"><div data-formula-diagram>${g}</div><p data-formula-line>A x B = 6</p></div>`;
const box = (n, ops) => Array.from({ length: n }, () => '<span data-diagram-input>1</span>').join('') + Array.from({ length: ops }, () => '<i data-diagram-op>x</i>').join('') + '<b data-diagram-result>6</b>';
dryRunSuite(test, assert, spec, dlg(box(2, 2)), [
  ['there is no diagram', '<div role="dialog"><p>x</p></div>'], ['a sign is missing', dlg(box(2, 1))], ['the result is not the shown amount', dlg(box(2, 2).replace('>6<', '>7<'))], ['the dialog is not open', '<p>none</p>'],
], { session: '1', uc: 'x' });
// REQ-492 fail-first: after the detail drawer is open a page-wide Edit value button is covered; the walk must click its own row's button.
const page = (uc) => `<div style="position:relative">
  <div id="r1"><input type="checkbox" aria-label="Select Other"><button>Edit value</button><button>Build MVP</button></div>
  <div id="r2"><input type="checkbox" aria-label="Select ${uc}"><button onclick="document.body.insertAdjacentHTML('beforeend','<div role=dialog><p>Value</p><div data-formula-diagram>d</div></div>')">Edit value</button><button>Build MVP</button></div>
  <div style="position:fixed;inset:0;pointer-events:none"></div></div>`;
test('REQ-492: steps click the chosen row Edit value, not the first one on the page', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); await p.setContent(page('Mine')); p.setDefaultTimeout(3000);
    await p.evaluate(() => { document.querySelector('#r1 button').disabled = true; }); // a disabled first button: a page-wide first() click would time out
    await spec.steps(p, { uc: 'Mine' });
    assert.equal(await p.locator('[role=dialog]').count(), 1);
  } finally { await b.close(); }
});
// REQ-492 fail-first (q492r3 live run): Edit value opens the REQ-771 panel; the diagram is only in the wizard that Recalculate opens.
test('REQ-492: steps press Recalculate in the Edit value panel to reach the wizard with the diagram', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(3000);
    await p.setContent('<div><input type="checkbox" aria-label="Select Mine"><button id="e">Edit value</button><button>Build MVP</button></div>');
    await p.evaluate(() => { document.getElementById('e').onclick = () => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.innerHTML = '<p>Edit value</p><button>Recalculate</button>'; d.querySelector('button').onclick = () => { d.innerHTML = '<div data-formula-diagram>d</div>'; }; document.body.append(d); }; });
    await spec.steps(p, { uc: 'Mine' });
    assert.equal(await p.locator('[role=dialog] [data-formula-diagram]').count(), 1);
  } finally { await b.close(); }
});
