import test from 'node:test';
import assert from 'node:assert/strict';
import { jobSucceeded } from './jobState.mjs';
test('Finished, Succeeded and Terminated pass', () => { for (const l of ['Finished', 'Succeeded', 'Terminated']) assert.equal(jobSucceeded(l), true, l); });
test('Failed, Cancelled, empty and undefined fail', () => { for (const l of ['Failed', 'Cancelled', 'Timed out', '', undefined]) assert.equal(jobSucceeded(l), false, String(l)); });
