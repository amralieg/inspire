import test from 'node:test';
import assert from 'node:assert/strict';
import { jobEndedOk } from '../jobState.mjs';
test('M02: the Monitor labels a successful run "Finished"', () => { assert.equal(jobEndedOk('Finished'), true); assert.equal(jobEndedOk('Finished with a warning'), true); });
test('M02: failed, stopped or missing runs are not a pass', () => { for (const s of ['Failed', 'Stopped', 'Timed out', 'Finished with failures', '', undefined]) assert.equal(jobEndedOk(s), false, String(s)); });
