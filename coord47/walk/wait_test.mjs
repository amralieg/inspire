// b275: --wait must not return on a session that is still running (placeholder row: done, 1%, completed_on null).
import assert from 'node:assert/strict';
import { discoverEnded, discoverOk, WAIT_CAP_MIN } from './waitdone.mjs';
const placeholder = { processing_status: 'done', completed_percent: 1, completed_on: null };
assert.equal(discoverEnded('Running', placeholder), '', 'running job + placeholder row must keep waiting');
assert.equal(discoverEnded('?', placeholder), '', 'unknown job line + placeholder row must keep waiting');
assert.equal(discoverEnded('?', { processing_status: 'ready', completed_percent: 100, completed_on: '2026-12-10T21:00:00Z' }) !== '', true, 'finished row ends the wait');
assert.equal(discoverEnded('Succeeded', null), 'Succeeded', 'terminal job line ends the wait');
assert.equal(discoverEnded('Running', null), '');
assert.ok(WAIT_CAP_MIN <= 85, 'cap must fit the 5400s job cap');
for (const ok of ['Succeeded', 'Finished', 'Terminated', 'Succeeded (session finished)']) assert.equal(discoverOk(ok), true, `M02 accepts ${ok}`);
for (const bad of ['', 'Running', 'Failed', undefined]) assert.equal(discoverOk(bad), false, `M02 rejects ${bad}`);
console.log('PASS wait_test');
