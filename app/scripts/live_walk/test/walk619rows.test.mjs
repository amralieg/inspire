import test from 'node:test'; import assert from 'node:assert/strict';
import { spec } from '../walk619rows.mjs';
// REQ-619 (wb27r2): the walk is red when fewer rows than the SQL count are on the page, or Report issue is missing or errors.
test('REQ-619: every row and Report issue passes', async () => { assert.deepEqual(await spec.expect(null, { rows: 696, count: '696', rep: 1, after: 'Report an issue' }), []); });
test('REQ-619: missing rows fail', async () => { assert.ok((await spec.expect(null, { rows: 20, count: '696', rep: 1 })).length > 0); });
test('REQ-619: no Report issue control fails', async () => { assert.ok((await spec.expect(null, { rows: 696, count: '696', rep: 0 })).length > 0); });
test('REQ-619: a Report issue error fails', async () => { assert.ok((await spec.expect(null, { rows: 696, count: '696', rep: 1, after: 'Something went wrong' })).length > 0); });
test('REQ-619: the route opens the given run Review page', () => { assert.equal(spec.route({ session: '7' }), '/#/review/7'); });
