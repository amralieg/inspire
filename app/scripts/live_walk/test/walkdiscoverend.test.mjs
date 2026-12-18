import test from 'node:test'; import assert from 'node:assert/strict';
import { discoverEndedOk } from '../walkpick.mjs';
// q175r4 M02_monitor_done: the Monitor shows "Databricks job: Finished" for a completed run; the old /Succe|Terminated/ check marked it FAIL.
test('a finished or succeeded Discover job passes', () => {
  for (const l of ['Finished', 'Succeeded', 'Success', 'Terminated']) assert.equal(discoverEndedOk(l), true, l);
});
test('failed, cancelled, timed out, skipped or unknown jobs never pass', () => {
  for (const l of ['Failed', 'Internal error', 'Canceled', 'Cancelled', 'Timed out', 'Skipped', '', undefined, '?']) assert.equal(discoverEndedOk(l), false, String(l));
});
