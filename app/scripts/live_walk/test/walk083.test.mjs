import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, expectOn } from './dryRun.mjs'; import { spec } from '../walk083.mjs';
const msg = '{"error":"Only the owners of this use case can change its settings: the person who asked for v2 and the App owners it names"}';
const ok = [{ status: 403, text: msg }, { status: 403, text: msg }];
dryRunSuite(test, assert, spec, '<main>Build</main>', [
  ['a non-owner is let through', '<main>Build</main>', { refusals: [{ status: 200, text: '{}' }, ok[1]] }],
  ['the refusal does not name the owners', '<main>Build</main>', { refusals: [{ status: 403, text: 'forbidden' }, ok[1]] }],
  ['a route was not probed', '<main>Build</main>', { refusals: [ok[0]] }],
  ['the page is blank', ''],
], { session: '1', uc: 'UC-1', database: 'c.s', warehouse: 'w', refusals: ok });
test('REQ-083: needs the use case and the database', () => { assert.deepEqual(spec.needs, ['session', 'uc', 'database', 'warehouse']); });
