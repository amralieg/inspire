// T-587-UI-06 / T-587-A-01: the App's domain-name validator (shared/domainRules.mjs) gives the expected verdict for every fixture in
// shared/domain_rules_fixtures.json. The same fixtures run against the Python validator in the agent. Locked: do not weaken.
const test = require('node:test');
const assert = require('node:assert/strict');
const fixtures = require('../../shared/domain_rules_fixtures.json');

test('every domain_rules_fixtures case gets the expected verdict', async () => {
  const mod = await import('../../shared/domainRules.mjs').catch(() => null);
  assert.ok(mod && typeof mod.validateName === 'function', 'app/shared/domainRules.mjs must export validateName');
  assert.ok(fixtures.cases.length >= 30);
  for (const c of fixtures.cases) {
    const got = mod.validateName(c.name, c.kind, c.user_named);
    assert.deepEqual(got, { valid: c.valid, repaired: c.repaired, problems: c.problems }, `${c.kind} ${JSON.stringify(c.name)} user_named=${c.user_named}`);
  }
});

test('the codes are the closed list', () => {
  assert.deepEqual(fixtures.problem_codes, ['empty', 'spacing', 'characters', 'case', 'word_count', 'plural', 'user_kept']);
});
