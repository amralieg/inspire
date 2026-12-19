import test from 'node:test'; import assert from 'node:assert/strict';
import { spec } from '../walk599.mjs';
// REQ-599: expect() reads the wizard texts the steps collected; a walk whose steps failed before collecting any must report a failure line, never throw.
test('REQ-599: no wizard texts collected gives a failure line, not a throw', async () => { const f = await spec.expect(null, {}); assert.ok(f.length > 0); assert.match(f[0], /REQ-599/); });
test('REQ-599: per-user wording passes', async () => { assert.deepEqual(await spec.expect(null, { texts: ['App access Each person signs in as themselves'] }), []); });
test('REQ-599: shared-rows wording fails', async () => { assert.ok((await spec.expect(null, { texts: ['Who sees which rows everyone sees the same rows'] })).length > 0); });
