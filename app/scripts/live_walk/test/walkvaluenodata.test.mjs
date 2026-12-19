import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkvaluenodata.mjs';
const body = 'Value story. Set your own numbers for this use case and carry on to the next step.';
const note = '<p role="note" data-fallback-notice>go/inspire could not read the data for this; the numbers are estimates you can change</p>';
dryRunSuite(test, assert, spec, `<div role="dialog">${note}<p>${body}</p></div>`, [
  ['the fallback notice is missing', `<div role="dialog"><p>${body}</p></div>`], ['the notice has other text', `<div role="dialog"><p role="note" data-fallback-notice>oops</p><p>${body}</p></div>`],
  ['the dialog shows an error alert', `<div role="dialog">${note}<p role="alert">crash</p><p>${body}</p></div>`], ['the dialog is not open', '<p>nothing</p>'],
], { session: '1', uc: 'x' });
// REQ-558 fail-first (q558f1r5 live run): a page-wide first button is covered/disabled and a valued use case opens the Edit panel; the walk must use its own row and press Recalculate.
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
test('REQ-558: steps click the chosen row Edit value, then Recalculate, then Next', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(3000);
    await p.setContent('<div><input type="checkbox" aria-label="Select Other"><button id="o" disabled>Edit value</button><button>Build MVP</button></div><div><input type="checkbox" aria-label="Select Mine"><button id="e">Edit value</button><button>Build MVP</button></div>');
    await p.evaluate(() => { document.getElementById('e').onclick = () => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.innerHTML = '<p>Edit value</p><button>Recalculate</button>'; d.querySelector('button').onclick = () => { d.innerHTML = '<button>Next</button>'; d.querySelector('button').onclick = () => { d.innerHTML = '<p data-fallback-notice>kinds</p>'; }; }; document.body.append(d); }; });
    await spec.steps(p, { uc: 'Mine' });
    assert.equal(await p.locator('[role=dialog] [data-fallback-notice]').count(), 1);
  } finally { await b.close(); }
});

// REQ-558 fail-first (q558f1r6 live run 45528264686864): rows but no date column shows the period-assumed notice, which must pass; no notice at all must still fail.
test('REQ-558: expect accepts the period-assumed notice for tables with no date column', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(3000);
    await p.setContent(`<div role="dialog"><p role="note" data-period-assumed>This table has no date column, so go/inspire assumed its records cover one year. Treat the value as an estimate.</p><p>${body}</p></div>`);
    assert.deepEqual(await spec.expect(p, {}), []);
    await p.setContent(`<div role="dialog"><p role="note" data-period-assumed>oops</p><p>${body}</p></div>`);
    assert.equal((await spec.expect(p, {})).length, 1);
  } finally { await b.close(); }
});
