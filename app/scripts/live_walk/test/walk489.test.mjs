// REQ-489: the value label is styled uppercase, so a browser's innerText returns it in capitals; the walker must match it case-insensitively.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, LABEL } from '../walk489.mjs';
const ok = { icon: true, before: true, visible: true };
const seen = (text) => ({ startBody: '', runsBody: text, runs: 1, runBoxes: 1, disc: [ok], assets: [{ src: 'a.js', hasLabel: true, hasOld: false }], results: { sid: 's', header: 1, body: text, disc: [ok] } });
const run = (text) => spec.expect.call({ seen: seen(text) });
test('innerText with the label in capitals (CSS uppercase) passes', async () => { assert.deepEqual(await run(LABEL.toUpperCase() + ' · PER YEAR'), []); });
test('the label in its own case passes', async () => { assert.deepEqual(await run(LABEL), []); });
test('a page with no label still fails on both rows', async () => { assert.equal((await run('Cost of this run')).length, 2); });
