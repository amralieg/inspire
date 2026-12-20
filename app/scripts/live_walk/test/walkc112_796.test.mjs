// REQ-796: the walk's expectations fail on a planted bad state (no Try again, a second request sent, no re-read) and pass on the asked behaviour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spec } from '../walkc112_796.mjs';

const good = { locked: 2, tryBefore: 0, sentAfterRequest: 1, tryAfter: 1, checked: 1, sentAfterTry: 1, rowText: 'Request sent Still no access. Try again after the owner grants it.' };
const run = (over) => spec.expect(null, { r: { ...good, ...over } });

test('REQ-796 walk passes the asked behaviour', async () => { assert.deepEqual(await run({}), []); });
test('REQ-796 walk fails when Try again is missing after Request', async () => { assert.ok((await run({ tryAfter: 0 })).length > 0); });
test('REQ-796 walk fails when Try again sends a second request', async () => { assert.ok((await run({ sentAfterTry: 2 })).length > 0); });
test('REQ-796 walk fails when Try again never re-reads access', async () => { assert.ok((await run({ checked: 0 })).length > 0); });
test('REQ-796 walk fails when Try again shows before Request', async () => { assert.ok((await run({ tryBefore: 1 })).length > 0); });
