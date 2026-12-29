import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk085.mjs';
const good = '<div data-performance><h1>Performance</h1><p>Your numbers</p></div>';
dryRunSuite(test, assert, spec, good, [
  ['My work does not open', '<div><h1>Work</h1></div>'], ['the page says 404', '<div data-performance><p>404</p></div>'],
  ['the page shows a not found note', '<div data-performance><p>Resource not found</p></div>'], ['a load error tile shows', '<div data-performance><div class="tile-err">x</div></div>'],
], { demo: 'nyctaxi', mvp: 'AI01-UC01' });
