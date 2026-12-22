import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coarseGrants } from '../../src/lib/permissionBus.js';

const t = (n, who = 'me@example.com') => `GRANT SELECT ON TABLE \`c\`.\`s\`.\`${n}\` TO \`${who}\``;

test('REQ-408: several tables of one schema ask one schema-level grant', () => {
  const out = coarseGrants([t('a'), t('b'), t('c')]);
  assert.deepEqual(out, ['GRANT SELECT ON SCHEMA `c`.`s` TO `me@example.com`']);
});

test('REQ-408: a lone table and non-table grants are kept', () => {
  const use = 'GRANT USE CATALOG ON CATALOG `c` TO `me@example.com`';
  assert.deepEqual(coarseGrants([use, t('a')]), [use, t('a')]);
});
