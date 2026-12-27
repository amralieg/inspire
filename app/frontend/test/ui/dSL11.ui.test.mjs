// D-SL-11 (REQ-418): the identity step shows in the wizard only when a source has row filters or column masks (or under Advanced after v1);
// otherwise it is hidden. Row-named proof on the real wizard code. The "service principal by default" half was replaced by REQ-599
// (Amr, 30 Nov: each viewer signs in as themselves by default), so the default is pinned as 'user' here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { appAccessShown, APP_ACCESS_CHOICES, APP_ACCESS_DEFAULT } from '../../src/lib/implementWizard.js';

test('D-SL-11: the identity choice is hidden for a source with no row filter or column mask and shown when one is detected', () => {
  assert.equal(appAccessShown({ policied: false }), false);
  assert.equal(appAccessShown({}), false);
  assert.equal(appAccessShown(undefined), false);
  assert.equal(appAccessShown({ policied: true }), true);
});

test('D-SL-11: after v1 (Add, Remove, Vibe) the choice is available under Advanced settings', () => {
  assert.equal(appAccessShown({ policied: false, editing: true }), true);
});

test('D-SL-11: both identities stay offered, and the default is the REQ-599 viewer identity', () => {
  assert.deepEqual(APP_ACCESS_CHOICES.map((c) => c.id).sort(), ['sp', 'user']);
  assert.equal(APP_ACCESS_DEFAULT, 'user');
});
