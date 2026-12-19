import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkvaluenodata.mjs';
const body = 'Value story. Set your own numbers for this use case and carry on to the next step.';
const note = '<p role="note" data-fallback-notice>go/inspire could not read the data for this; the numbers are estimates you can change</p>';
dryRunSuite(test, assert, spec, `<div role="dialog">${note}<p>${body}</p></div>`, [
  ['the fallback notice is missing', `<div role="dialog"><p>${body}</p></div>`], ['the notice has other text', `<div role="dialog"><p role="note" data-fallback-notice>oops</p><p>${body}</p></div>`],
  ['the dialog shows an error alert', `<div role="dialog">${note}<p role="alert">crash</p><p>${body}</p></div>`], ['the dialog is not open', '<p>nothing</p>'],
], { session: '1', uc: 'x' });
