import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkvaluerecords0.mjs';
const box = (t) => `<div role="dialog"><div data-formula-box="volume"><span>Records counted</span><b>${t}</b></div></div>`;
dryRunSuite(test, assert, spec, box('Not set'), [
  ['shows 0', box('0')], ['no Records counted box', '<div role="dialog"><p>x</p></div>'],
], { session: '1', uc: 'x' });
