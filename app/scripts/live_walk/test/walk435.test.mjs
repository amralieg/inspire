import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, PARTS, problemsOf } from '../walk435.mjs';
// REQ-435: the walk reads the Kinds page of the wizard (the old "Value that is not in your data" section is gone), so a state with all five Kinds passes.
const good = { kinds: [...PARTS, 'Brand perception'], editVisible: true, panelButtons: ['Keep', 'Let me add manually', 'Recalculate'], boxAfterCalc: '$5,000', boxAfterEdit: '$123,456', editVisibleAfter: true };
dryRunSuite(test, assert, spec, '<p>box</p>', [
  ['a value part is missing from the Kinds', '<p/>', { state: { ...good, kinds: PARTS.slice(1) } }],
  ['no Kinds were listed', '<p/>', { state: { ...good, kinds: [] } }],
  ['no Edit value button', '<p/>', { state: { ...good, editVisible: false } }],
  ['the manual number is not shown', '<p/>', { state: { ...good, boxAfterEdit: '$5,000' } }],
  ['the box is not re-editable after the edit', '<p/>', { state: { ...good, editVisibleAfter: false } }],
], { session: '1', uc: 'x', state: good });
test('REQ-435: problemsOf is empty for a good state', () => assert.deepEqual(problemsOf(good), []));
// REQ-435 fail-first (q435fr2 live run 1120047901570000): after the detail drawer opens, a page-wide first "Calculate value" button is a covered row
// button and the click times out; the walk must press its own row's button and never open the drawer first.
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
test('REQ-435: steps click the chosen use case row button, not the first one on the page', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(2000);
    await p.setContent(`<div id="r1"><input type="checkbox" aria-label="Select Other"><button disabled>Calculate value</button><button>Build MVP</button></div>
      <div id="r2"><input type="checkbox" aria-label="Select Mine"><span>Mine</span><button id="c">Calculate value</button><button>Build MVP</button></div>`);
    await p.evaluate(() => { document.getElementById('c').onclick = () => { window.__clicked = true; throw new Error('stop'); }; });
    await spec.steps(p, { uc: 'Mine', out: '/tmp' }).catch(() => {});
    assert.equal(await p.evaluate(() => window.__clicked === true), true);
  } finally { await b.close(); }
});
