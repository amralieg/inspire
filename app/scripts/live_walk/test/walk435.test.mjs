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
// REQ-435 fail-first (q435fr3 live run 852763610027885): Next changes the dialog text at once and the Kinds page renders later; the walk pressed Next again
// in between, skipped Kinds and never read the five parts. The walk must wait for the Kinds page before it presses Next again.
test('REQ-435: steps wait for the Kinds page and never press Next past it', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(2000);
    await p.setContent(`<div><input type="checkbox" aria-label="Select Mine"><button id="c">Calculate value</button><button>Build MVP</button></div>`);
    await p.evaluate(() => {
      document.getElementById('c').onclick = () => {
        const d = document.createElement('div'); d.setAttribute('role', 'dialog');
        d.innerHTML = '<ol aria-label="Steps"><li>Data</li></ol><div id="body">data</div><button id="n">Next</button>'; document.body.append(d);
        let stage = 0; const n = d.querySelector('#n'), body = d.querySelector('#body');
        n.onclick = () => {
          stage++;
          if (stage === 1) { body.textContent = 'Counting'; setTimeout(() => { body.innerHTML = '<div data-wizard-page="kinds"><input type="checkbox" aria-label="Include Time saved" checked><input type="checkbox" aria-label="Include Cost cut"></div>'; }, 1500); }
          else { if (!document.querySelector('[data-wizard-page=kinds]')) window.__over = true; body.innerHTML = '<button>Accept and save</button>'; n.remove(); }
        };
      };
    });
    const a = { uc: 'Mine', out: '/tmp' };
    await spec.steps(p, a).catch(() => {});
    assert.equal(await p.evaluate(() => window.__over === true), false);
    assert.deepEqual(a.state.kinds, ['Time saved', 'Cost cut']);
  } finally { await b.close(); }
});
