const test = require('node:test');
const assert = require('node:assert/strict');
const { widenToSchemas } = require('../lib/accessRequest');
const { coarseGrants } = require('../lib/grantScope');

const P = '`p@example.com`';
const never = async () => { throw new Error('no listing needed'); };

test('D-GRAIN-3A: a schema pick asks at schema level, one line for any number of table grants under it', () => {
  const out = coarseGrants([
    `GRANT USE SCHEMA ON SCHEMA \`main\`.\`s\` TO ${P}`,
    `GRANT SELECT ON SCHEMA \`main\`.\`s\` TO ${P}`,
    ...Array.from({ length: 5 }, (_, i) => `GRANT SELECT ON TABLE \`main\`.\`s\`.\`t${i}\` TO ${P}`),
  ]);
  assert.deepEqual(out, [`GRANT USE SCHEMA ON SCHEMA \`main\`.\`s\` TO ${P}`, `GRANT SELECT ON SCHEMA \`main\`.\`s\` TO ${P}`]);
});

test('D-GRAIN-3A: a whole-catalog pick in the access request stays a catalog line and a schema pick stays a schema line', async () => {
  const picks = [
    { type: 'CATALOG', full_name: 'main', need: ['person'] },
    { type: 'SCHEMA', full_name: 'other.s', need: ['person'] },
  ];
  assert.deepEqual(await widenToSchemas(never, picks), picks);
});

test('D-GRAIN-3A: many table picks in one schema become one schema line, never one line per table', async () => {
  const tables = Array.from({ length: 4 }, (_, i) => ({ type: 'TABLE', full_name: `c.s.t${i}`, need: ['person'] }));
  assert.deepEqual(await widenToSchemas(never, tables), [{ type: 'SCHEMA', full_name: 'c.s', need: ['person'] }]);
});

test('D-GRAIN-3A: a whole-catalog pick asks at catalog level, and the schema and table lines under it are dropped', () => {
  const out = coarseGrants([
    `GRANT USE CATALOG ON CATALOG \`main\` TO ${P}`,
    `GRANT USE SCHEMA ON SCHEMA \`main\`.\`s\` TO ${P}`,
    `GRANT SELECT ON SCHEMA \`main\`.\`s\` TO ${P}`,
    `GRANT SELECT ON TABLE \`main\`.\`s\`.\`t1\` TO ${P}`,
    `GRANT SELECT ON TABLE \`main\`.\`u\`.\`t2\` TO ${P}`,
  ], { wholeCatalogs: ['main'] });
  assert.deepEqual(out, [`GRANT USE CATALOG ON CATALOG \`main\` TO ${P}`, `GRANT SELECT ON CATALOG \`main\` TO ${P}`]);
});
