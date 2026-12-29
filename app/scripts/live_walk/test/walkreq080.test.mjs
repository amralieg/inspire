import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkreq080.mjs';
const page = (n, cls = 'pager-n') => `<main><table><tbody><tr><td>r</td></tr></tbody></table><div class="pager"><span class="${cls}">${n}</span></div></main>`;
const good = page('Showing 1 to 25 of more than 10,000');
dryRunSuite(test, assert, spec, good, [
  ['the pager is missing', '<main><p>loading</p></main>'],
  ['the list has no rows', '<main><div class="pager"><span class="pager-n">Showing 1 to 25 of more than 10,000</span></div></main>'],
  ['the count is not capped', page('Showing 1 to 25 of 10,000,000')],
  ['page one is slower than the limit', good, { firstMs: 16000 }],
  ['page two is slower than the limit', good, { secondMs: 16000 }],
  ['page two shows the same text', good, { firstText: 'Showing 1 to 25 of more than 10,000', secondText: 'Showing 1 to 25 of more than 10,000' }],
  ['a records answer was not 200', good, { badRecords: ['500'] }],
], { runid: '1', firstMs: 900, secondMs: 800, firstText: 'Showing 1 to 25 of more than 10,000', secondText: 'Showing 26 to 50 of more than 10,000', badRecords: [] });
