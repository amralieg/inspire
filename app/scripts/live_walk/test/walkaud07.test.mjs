import test from 'node:test'; import assert from 'node:assert/strict';
import { spec } from '../walkaud07.mjs';
const run = (obs) => spec.expect(null, { obs });
test('centred tabs near the top pass', async () => assert.deepEqual(await run({ n: 2, vw: 1440, centre: 722, top: 120 }), []));
test('left-aligned tabs fail', async () => assert.equal((await run({ n: 2, vw: 1440, centre: 300, top: 120 })).length, 1));
test('tabs far down the page fail', async () => assert.equal((await run({ n: 2, vw: 1440, centre: 720, top: 700 })).length, 1));
test('no tabs fail', async () => assert.ok((await run({ n: 0, vw: 1440 })).length >= 1));
