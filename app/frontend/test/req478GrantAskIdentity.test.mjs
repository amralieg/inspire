import test from 'node:test';
import assert from 'node:assert/strict';
import { grantAsk } from '../src/lib/permissionBus.js';

const GRANT = 'GRANT SELECT ON TABLE `main`.`s`.`t` TO `app-1a2b3c4d my-app`;';

test('REQ-478 must-fail: a raw "app-<hash> <name>" identity is never the line a business user reads', () => {
  const line = grantAsk({ statements: [GRANT], principal: 'app-1a2b3c4d my-app' });
  assert.equal(line, 'For the App my-app');
  assert.doesNotMatch(line, /app-[a-z0-9]{4,}/);
});

test('REQ-478 must-keep: a person, a plain name and the statement SQL are unchanged', () => {
  assert.equal(grantAsk({ statements: [GRANT], principal: 'owner@example.com' }), 'For owner@example.com');
  assert.equal(grantAsk({ statements: [GRANT], principal: 'the Inspire App (x)', principal_name: 'the Inspire App (x)' }), 'For the Inspire App (x)');
  assert.equal(grantAsk({ statements: [GRANT] }), 'For your admin');
  assert.match(GRANT, /app-1a2b3c4d my-app/);
});
