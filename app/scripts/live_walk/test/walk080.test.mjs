import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk080.mjs';
const row = '<div data-use-case-row>Orders by region</div>';
dryRunSuite(test, assert, spec, `<main>${row}</main>`, [
  ['no use case row is shown', '<main><p>loading</p></main>'], ['the page shows an error alert', `<main>${row}<p role="alert">failed</p></main>`],
  ['the first row is slower than the limit', `<main>${row}</main>`, { openMs: 31000 }],
], { session: '1', openMs: 500 });
