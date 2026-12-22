const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

const VIEW = '`cat`.`sch`.`results_view`';
const PERSON = 'person@example.com';
const PERSON_ID = '7c1d2e3f-0000-4000-8000-000000000001';
const owners = (me) => ['catalog', 'schema', 'table'].map((level) => ({ level, privilege: 'OWNER', principal: 'someone-else', mine: false, me }));
const reads = (principal, mine, me) => [
  { level: 'catalog', privilege: 'USE CATALOG', principal, mine, me },
  { level: 'schema', privilege: 'USE SCHEMA', principal, mine, me },
  { level: 'table', privilege: 'SELECT', principal, mine, me },
  { level: 'table', privilege: 'READ METADATA', principal, mine, me },
];
const open = (plan) => [...plan.grants, ...plan.gaps];

test('a person who reads the view through one of her groups needs no grant', () => {
  const plan = I.accessPlan(VIEW, [...owners(PERSON), ...reads('readers', true, PERSON)], PERSON, { needs: I.IMPLEMENT_SOURCE_NEEDS });
  assert.deepEqual(open(plan), []);
});

test('a read granted to the person by identity id is held', () => {
  const plan = I.accessPlan(VIEW, [...owners(PERSON), ...reads(PERSON_ID, false, PERSON)], PERSON, { needs: I.IMPLEMENT_SOURCE_NEEDS, aliases: [PERSON_ID] });
  assert.deepEqual(open(plan), []);
});

test('group membership checked as someone else does not count for the person', () => {
  const plan = I.accessPlan(VIEW, [...owners('app-sp'), ...reads('readers', true, 'app-sp')], PERSON, { needs: I.IMPLEMENT_SOURCE_NEEDS });
  assert.ok(open(plan).length > 0);
});

test('a group the person is not in still leaves the read open', () => {
  const plan = I.accessPlan(VIEW, [...owners(PERSON), ...reads('readers', false, PERSON)], PERSON, { needs: I.IMPLEMENT_SOURCE_NEEDS });
  assert.ok(open(plan).length > 0);
});
