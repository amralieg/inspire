import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkcaseplan400.mjs';
const dlg = '<div role="dialog"><button>Calculate now</button></div>';
dryRunSuite(test, assert, spec, dlg, [
  ['the plan route answered 400', dlg, { responses: ['400 /api/inspire/value/plan'] }], ['the dialog shows an error alert', '<div role="dialog"><p role="alert">Bad request</p></div>'],
  ['the dialog is gone', '<p>closed</p>'], ['no plan request was made', dlg, { responses: [] }],
], { session: '1', uc: 'x', responses: ['200 /api/inspire/value/plan'] });
