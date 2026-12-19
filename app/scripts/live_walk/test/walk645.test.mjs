import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, BLAME } from '../walk645.mjs';
// REQ-645 (wb27r2): the walk fails on the blame sentence and on an answer with neither destination nor neutral reason.
const run = async (seen) => { await spec.steps({ getByText: () => ({ waitFor: async () => {} }), waitForTimeout: async () => {}, evaluate: async () => seen }, { table: 't', grantee: 'g' }); return spec.expect(null, {}); };
const ok = { status: 200, d: { offered: false, reason: 'no one has set up where access requests for these go yet, so ask your Databricks admin to send them the copied text' }, body: '', page: '' };
test('REQ-645: neutral fallback passes', async () => { assert.deepEqual(await run(ok), []); });
test('REQ-645: offered with a destination passes', async () => { assert.deepEqual(await run({ ...ok, d: { offered: true, destinations: ['x'] } }), []); });
test('REQ-645: blame sentence in the answer fails', async () => { assert.ok((await run({ ...ok, body: 'Inspire cannot ask for access on your behalf here' })).length > 0); });
test('REQ-645: blame sentence on the page fails', async () => { assert.ok((await run({ ...ok, page: 'Ask the data owner to grant it' })).length > 0); });
test('REQ-645: neither destination nor neutral reason fails', async () => { assert.ok((await run({ ...ok, d: { offered: false, reason: 'failed' } })).length > 0); });
test('REQ-645: BLAME matches the old wording', () => { assert.match('Inspire cannot ask for access on your behalf here', BLAME); });
