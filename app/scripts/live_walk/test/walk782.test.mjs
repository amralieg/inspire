import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk782.mjs';
const row = (id, amt) => `<tr data-adjustment-row="${id}"><td><span data-adj-amount="${id}">${amt}</span></td></tr>`;
const page = (rows, extra = '') => `<div role="dialog"><h2>Your adjustments</h2><div data-wizard-page="adjustments">${rows}<p data-adj-summary>Before 1 after 2</p>${extra}</div></div>`;
dryRunSuite(test, assert, spec, page(row('a1', '+$50,000') + row('a2', '-$10,000')), [
  ['only one row', page(row('a1', '+$50,000'))], ['amount not counted', page(row('a1', 'not counted yet') + row('a2', 'not counted yet'))],
  ['error alert', page(row('a1', '+$5') + row('a2', '-$1'), '<p role="alert">x</p>')], ['step not reached', '<div role="dialog"><p>other</p></div>'],
], { session: '1', uc: 'x' });
