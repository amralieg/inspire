// REQ-408: a Permission Required dialog asks at schema level, never one line per table. Runs the real coarseGrants rule.
const test = require('node:test');
const assert = require('node:assert/strict');
const { coarseGrants } = require('../lib/grantScope');

const P = '`p@example.com`';
const sel = (schema, n) => `GRANT SELECT ON TABLE \`main\`.\`${schema}\`.\`t${n}\` TO ${P}`;

test('REQ-408 must-fail: 10 tables in each of two schemas ask 2 schema lines, not 20 table lines', () => {
  const input = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((n) => [sel('a', n), sel('b', n)]);
  const out = coarseGrants(input);
  assert.deepEqual(out, [`GRANT SELECT ON SCHEMA \`main\`.\`a\` TO ${P}`, `GRANT SELECT ON SCHEMA \`main\`.\`b\` TO ${P}`]);
  assert.ok(out.length < input.length);
});

test('REQ-408 must-keep: write privileges and quoted Postgres statements pass through exactly', () => {
  const modify = `GRANT MODIFY ON TABLE \`main\`.\`a\`.\`t1\` TO ${P}`;
  const pg = 'GRANT SELECT ON TABLE "public"."t1" TO "role_x"';
  const out = coarseGrants([sel('a', 1), sel('a', 2), modify, pg]);
  assert.deepEqual(out, [`GRANT SELECT ON SCHEMA \`main\`.\`a\` TO ${P}`, modify, pg]);
});
