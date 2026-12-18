import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { spec } from '../walkaud03cells.mjs';
// REQ-AUD-03: the Data-step cell walk must fail on a silent empty and pass when every unreadable table is named with Request Access or a reason.
const base = { cell: 'c1', schema: 'cat.sch', unreadable: 'secret_t', readable: 'open_t' };
test.after(closeBrowser);
test('REQ-AUD-03 cells: passes when unreadable is named with Request Access and readable is listed', async () => {
  assert.deepEqual(await expectOn(spec, '<p>x</p>', { ...base, _default: 'open_t', _all: 'open_t secret_t', _hasRequest: 1 }), []);
});
test('REQ-AUD-03 cells: passes with a named reason instead of the button', async () => {
  assert.deepEqual(await expectOn(spec, '<p>x</p>', { ...base, _default: 'open_t', _all: 'open_t secret_t cannot read', _hasRequest: 0 }), []);
});
for (const [name, extra] of [
  ['the unreadable table is not named (silent empty)', { _all: 'open_t', _hasRequest: 1 }],
  ['neither Request Access nor a reason shows', { _all: 'open_t secret_t', _hasRequest: 0 }],
  ['a readable table is missing', { _default: '', _all: 'secret_t', _hasRequest: 1 }],
]) test(`REQ-AUD-03 cells: fails when ${name}`, async () => {
  assert.ok((await expectOn(spec, '<p>x</p>', { ...base, _default: 'open_t', _all: 'open_t secret_t', _hasRequest: 1, ...extra })).length > 0);
});
test('REQ-AUD-03 cells: declares needs', () => { assert.deepEqual(spec.needs, ['cell', 'schema']); });
