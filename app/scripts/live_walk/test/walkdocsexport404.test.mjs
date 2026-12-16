import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkdocsexport404.mjs';
const ok = '<button>Download</button><button aria-label="Download deck.pptx">Download</button>';
dryRunSuite(test, assert, spec, ok, [
  ['a documents route answered 404', ok, { dl: ['404 /api/docs/export'] }], ['no document is listed', '<p>No documents</p>'], ['no route answered 200', ok, { dl: [] }],
  ['only the run-level Download menu exists (no listed file)', '<button>Download</button>'],
], { session: '1', dl: ['200 /api/docs/export'] });
