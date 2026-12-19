import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk594h.mjs';
const row = (t, b) => `<div><input type="checkbox" aria-label="Select ${t}"><button>${b}</button></div>`;
dryRunSuite(test, assert, spec, row('A', 'Edit value') + row('B', 'Edit value'), [
  ['one use case still shows "Calculate value"', row('A', 'Edit value') + row('B', 'Calculate value')], ['no use case shows "Edit value"', '<input type="checkbox" aria-label="Select A">'], ['no use case rows', '<p>empty</p>'],
], { session: '1' });
