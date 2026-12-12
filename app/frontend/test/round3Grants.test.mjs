// REQ-131, REQ-260 round 3: every GRANT the person can act on is a Permission Required entry (the one copy path).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appReadsChoices, appReadsPermission, ownSchemaPickPermission } from '../src/lib/implementWizard.js';

const READS = { tables: [{ table: 'main.s.orders', owner: 'data-eng', grants: ['GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp`', 'GRANT USE SCHEMA ON SCHEMA `main`.`s` TO `app-sp`'] }] };

test('the owner chooser carries the exact grant statements in Permission Required and no SQL copy path (must-keep / must-exclude)', () => {
  const copy = appReadsChoices(READS).find((c) => c.id === 'copy');
  assert.equal(copy.sql, undefined, 'no separate SQL copy path (REQ-260)');
  assert.deepEqual(copy.permissions[0].statements, ['GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp`', 'GRANT USE SCHEMA ON SCHEMA `main`.`s` TO `app-sp`']);
  assert.doesNotMatch(copy.label + copy.detail, /GRANT|SQL/);
  assert.equal(appReadsPermission({ tables: [] }), null, 'no grant, no entry');
});

test('picking Its own schema raises its CREATE SCHEMA entry; the build does not raise it on load (must-keep / must-exclude)', () => {
  const entry = { statements: ['GRANT CREATE SCHEMA ON CATALOG `main` TO `amr@x`'], principal: 'amr@x', why: 'why' };
  assert.equal(ownSchemaPickPermission('own', { permission: entry }), entry);
  assert.equal(ownSchemaPickPermission('inspire', { permission: entry }), null, 'picking the Inspire schema raises nothing');
  assert.equal(ownSchemaPickPermission('own', { place: 'inspire' }), null, 'no entry from the route, nothing to raise');
});

test('REQ-041: the owner is named by role, never by email, in the refusal text and Permission Required principal', () => {
  const grants = ['GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp`'];
  const emailOnly = { tables: [{ table: 'main.s.orders', owner: 'owner@example.com', grants }] };
  const entry = appReadsPermission(emailOnly);
  assert.equal(entry.principal, 'your data owner');
  assert.doesNotMatch(JSON.stringify(entry.why) + entry.principal, /@/);
  assert.equal(appReadsPermission({ tables: [{ ...emailOnly.tables[0], owner: 'data-eng' }] }).principal, 'data-eng', 'a group owner is still named');
});
