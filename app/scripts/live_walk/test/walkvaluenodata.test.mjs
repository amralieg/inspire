import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, expectOn } from './dryRun.mjs'; import { spec, rowValueButton } from '../walkvaluenodata.mjs';
const body = 'Value story. Set your own numbers for this use case and carry on to the next step.';
const note = '<p role="note" data-fallback-notice>go/inspire could not read the data for this; the numbers are estimates you can change</p>';
dryRunSuite(test, assert, spec, `<div role="dialog">${note}<p>${body}</p></div>`, [
  ['the fallback notice is missing', `<div role="dialog"><p>${body}</p></div>`], ['the notice has other text', `<div role="dialog"><p role="note" data-fallback-notice>oops</p><p>${body}</p></div>`],
  ['the dialog shows an error alert', `<div role="dialog">${note}<p role="alert">crash</p><p>${body}</p></div>`], ['the dialog is not open', '<p>nothing</p>'],
], { session: '1', uc: 'x' });

// The list button's name starts with "+" ("+ Calculate value at stake"): the row button is found by role and name, in its own row, with other rows and a saved-plan row present.
const rows = '<ul><li><span>Plan saved</span><button><span>Calculate again</span></button></li><li><span>Empty case</span><button><span>+</span><span>Calculate value</span><span>at stake</span></button></li><li><span>Other case</span><button><span>+</span><span>Calculate value</span><span>at stake</span></button></li></ul><div id="panel"><button>Calculate again</button></div>';
test('C72-VALUE-NODATA: the "+" prefixed list button is matched inside its own row', async () => {
  const hit = async (uc) => expectOn({ expect: async (page) => [await rowValueButton(page, uc).evaluate((b) => b.closest('li').firstChild.textContent)] }, rows);
  assert.deepEqual(await hit('Empty case'), ['Empty case']);
  assert.deepEqual(await hit('Other case'), ['Other case']);
  assert.deepEqual(await hit('Plan saved'), ['Plan saved']);
});
