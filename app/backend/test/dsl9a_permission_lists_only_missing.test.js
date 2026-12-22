// D-SL-9A (Amr): Permission Required lists only the grants the App lacks; the full set only when the access check itself failed.
// Row-named proof on the real access plan (the list the dialog prints). The planted must-fail is a stub plan that always lists the
// full set; the same assertions catch it. Must-keep runs on the real accessPlan.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement.js');

const SP = 'sp-app';
const TABLE = 'main.s.orders';
const ROW = (level, privilege) => ({ level, privilege, principal: SP, mine: 'false', me: 'person@example.com' });
const OWNER = { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'person@example.com' };
const HELD_ALL_BUT_METADATA = [ROW('catalog', 'USE CATALOG'), ROW('catalog', 'BROWSE'), ROW('schema', 'USE SCHEMA'), ROW('table', 'SELECT'), OWNER];
const listed = (plan) => [...plan.grants, ...plan.gaps].map((g) => g.privilege);

const realPlan = (rows) => I.accessPlan(TABLE, rows, SP, { needs: I.IMPLEMENT_SOURCE_NEEDS });
const fullSetStub = () => I.accessPlan(TABLE, null, SP, { needs: I.IMPLEMENT_SOURCE_NEEDS }); // ignores what is held

function onlyMissingIsListed(planOf) {
  assert.deepEqual(listed(planOf(HELD_ALL_BUT_METADATA)), ['READ METADATA']);
}

test('D-SL-9A must-keep: with everything but READ METADATA held, only READ METADATA is listed', () => {
  onlyMissingIsListed(realPlan);
});

test('D-SL-9A must-keep: with everything held, nothing is listed', () => {
  assert.deepEqual(listed(realPlan([...HELD_ALL_BUT_METADATA, ROW('table', 'READ METADATA')])), []);
});

test('D-SL-9A must-keep: when the access check itself failed (no rows), the full set is listed', () => {
  const all = listed(realPlan(null));
  for (const [p] of I.IMPLEMENT_SOURCE_NEEDS) assert.ok(all.includes(p), `${p} missing from the full set ${all}`);
  assert.ok(all.length > 1);
});

test('D-SL-9A must-fail (planted stub that always lists the full set): the only-missing check catches it', () => {
  assert.throws(() => onlyMissingIsListed(fullSetStub), assert.AssertionError);
});
