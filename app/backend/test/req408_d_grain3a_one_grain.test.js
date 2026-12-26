const test = require('node:test');
const assert = require('node:assert/strict');
const { widenToSchemas } = require('../lib/accessRequest');
const { majorityGrants } = require('../lib/grantScope');

const grant = (t) => `GRANT SELECT ON TABLE \`c\`.\`s\`.\`t${t}\` TO \`sp\``;
const SCHEMA_GRANT = 'GRANT SELECT ON SCHEMA `c`.`s` TO `sp`';
const picks = (n) => Array.from({ length: n }, (_, i) => ({ type: 'TABLE', full_name: `c.s.t${i}`, need: ['person'] }));
const listing = (total) => async () => ({ ok: true, data: { tables: Array.from({ length: total }, (_, i) => ({ full_name: `c.s.t${i}` })) } });

test('D-GRAIN-3A: 2 of 10 tables ask the schema in the Permission Required dialog', () => {
  assert.deepEqual(majorityGrants([grant(0), grant(1)], { 'c.s': 10 }), [SCHEMA_GRANT]);
});

test('D-GRAIN-3A: 1 table of a schema of 10 asks the schema in the dialog; 1 of 2 stays at the table', () => {
  assert.deepEqual(majorityGrants([grant(0)], { 'c.s': 10 }), [SCHEMA_GRANT]);
  assert.deepEqual(majorityGrants([grant(0)], { 'c.s': 2 }), [grant(0)]);
});

test('D-GRAIN-3A: the dialog and the grant request ask the same grain for every pick count and schema size', async () => {
  for (const needed of [1, 2, 3, 6]) {
    for (const total of [needed, 2, 3, 10]) {
      if (total < needed) continue;
      const widened = await widenToSchemas(listing(total), picks(needed));
      const requestAsksSchema = widened.length === 1 && widened[0].type === 'SCHEMA';
      const dialog = majorityGrants(picks(needed).map((p, i) => grant(i)), { 'c.s': total });
      assert.equal(dialog.includes(SCHEMA_GRANT), requestAsksSchema, `${needed} of ${total}: request ${JSON.stringify(widened)}, dialog ${JSON.stringify(dialog)}`);
    }
  }
});
