// D-GRAIN-3A (Amr): ask at the picked level: a whole-catalog pick asks catalog level, any table or schema pick asks schema level, never one line per table.
const test = require('node:test');
const assert = require('node:assert/strict');
const { coarseGrants } = require('../lib/grantScope');

const P = '`p@example.com`';
const T = (n) => `GRANT SELECT ON TABLE \`main\`.\`s\`.\`t${n}\` TO ${P}`;
const USE_CAT = `GRANT USE CATALOG ON CATALOG \`main\` TO ${P}`;
const USE_SCH = `GRANT USE SCHEMA ON SCHEMA \`main\`.\`s\` TO ${P}`;

test('D-GRAIN-3A: a table pick asks at schema level, one line for ten tables', () => {
  const out = coarseGrants([USE_CAT, USE_SCH, ...Array.from({ length: 10 }, (_, i) => T(i))]);
  assert.deepEqual(out, [USE_CAT, USE_SCH, `GRANT SELECT ON SCHEMA \`main\`.\`s\` TO ${P}`]);
});

test('D-GRAIN-3A: a whole-catalog pick asks at catalog level', () => {
  const out = coarseGrants([USE_CAT, USE_SCH, T(1), T(2)], { wholeCatalogs: ['main'] });
  assert.deepEqual(out, [USE_CAT, `GRANT SELECT ON CATALOG \`main\` TO ${P}`]);
});
