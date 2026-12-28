import test from 'node:test';
import assert from 'node:assert/strict';
import { grantFailurePermissions } from '../src/lib/implementWizard.js';

test('REQ-226: a failed grant never targets the admins group', () => {
  const out = grantFailurePermissions({ failed: ['GRANT SELECT ON TABLE c.s.t TO `admins`: denied', 'GRANT SELECT ON TABLE c.s.t TO `app-sp`: denied'] });
  assert.deepEqual(out.map((p) => p.principal), ['app-sp']);
});

test('REQ-226: the copy names the App identity that needs the grant', () => {
  const [p] = grantFailurePermissions({ failed: ['GRANT SELECT ON TABLE c.s.t TO `app-sp`: denied'] });
  assert.match(p.why, /App identity app-sp/);
});

test('REQ-478: a raw "app-<hash> <name>" identity never reaches the copy', () => {
  const [p] = grantFailurePermissions({ failed: ['GRANT SELECT ON TABLE c.s.t TO `app-1a2b3c4d my-app`: denied'] });
  assert.doesNotMatch(p.why, /app-1a2b3c4d/);
  assert.match(p.why, /the App my-app/);
});
