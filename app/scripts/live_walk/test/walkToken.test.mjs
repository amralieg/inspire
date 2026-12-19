// REQ-1151: a lifecycle walk outlives one OAuth token (about an hour); the walk reads the job's refreshed token file on every call.
import test from 'node:test'; import assert from 'node:assert/strict';
import { walkToken } from '../walkToken.mjs';

test('must fail: the env token alone goes stale, so a token file written later wins', () => {
  assert.equal(walkToken({ WALK_TOKEN: 'old', WALK_TOKEN_FILE: '/x' }, () => 'new\n'), 'new');
});
test('must keep: no token file, or an unreadable or empty one, falls back to the env token', () => {
  assert.equal(walkToken({ WALK_TOKEN: 'old' }, () => 'new'), 'old');
  assert.equal(walkToken({ WALK_TOKEN: 'old', WALK_TOKEN_FILE: '/x' }, () => { throw new Error('ENOENT'); }), 'old');
  assert.equal(walkToken({ WALK_TOKEN: 'old', WALK_TOKEN_FILE: '/x' }, () => '  '), 'old');
  assert.equal(walkToken({}, () => 'x'), '');
});
