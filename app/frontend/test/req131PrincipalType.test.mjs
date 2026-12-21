// REQ-131: the Share with picker always sends the kind it searches, so a group search never loads users.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { principalSearchUrl, PRINCIPAL_KINDS } from '../src/lib/implementWizard.js';

test('every picker search carries type=group or type=user, group by default', () => {
  assert.match(principalSearchUrl('a=1', 'an', 'group'), /&q=an&type=group$/);
  assert.match(principalSearchUrl('a=1', 'an', 'user'), /&type=user$/);
  assert.match(principalSearchUrl('a=1', 'an', 'both'), /&type=group$/);
  assert.deepEqual(PRINCIPAL_KINDS.map((k) => k.id), ['group', 'user']);
});

test('the wizard builds the principals request only through principalSearchUrl and has no type-less call', () => {
  const src = fs.readFileSync(new URL('../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /apiFetch\(principalSearchUrl\(q, principalQ, principalKind\)\)/);
  assert.doesNotMatch(src, /implement\/principals\?\$\{q\}&q=/);
});
