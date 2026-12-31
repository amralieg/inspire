import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkstartsync.mjs';
const wiz = '<div data-wiz-step="plan">Plan</div>';
dryRunSuite(test, assert, spec, wiz, [
  ['a start route answered 504', wiz, { posts: [{ path: '/api/inspire/plan/start', status: 504, ms: 60000 }] }],
  ['a start route ran past the proxy limit', wiz, { posts: [{ path: '/api/inspire/plan/start', status: 200, ms: 70000 }] }],
  ['the wizard did not open', '<p>home</p>'], ['an error alert is shown', `${wiz}<p role="alert">x</p>`],
], { posts: [{ path: '/api/inspire/plan/start', status: 200, ms: 4000 }] });
