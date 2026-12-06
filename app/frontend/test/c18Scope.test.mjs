// c18 (RC6-SET-02 scope step wall of dev warnings, RC6-SET-01 Links raw names): one short warning for many dev names; links read as table.column.
import test from 'node:test';
import assert from 'node:assert/strict';
import { devWarningLines } from '../src/lib/devNames.js';
import { linkLabel } from '../src/lib/tableRelationships.js';

test('RC6-SET-02: 40 dev catalogs give one short warning, a few keep one line each', () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ kind: 'catalog', name: `dev_c${i}` }));
  const lines = devWarningLines([{ kind: 'catalog', name: 'main' }, ...many]);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^40 catalogs look like dev catalogs; go\/inspire advises production data\./);
  assert.ok(lines[0].includes('dev_c0') && !lines[0].includes('dev_c39'), 'names are collapsed');
  assert.deepEqual(devWarningLines([{ kind: 'catalog', name: 'dev_sales' }]), ['dev_sales looks like a dev catalog; go/inspire advises production data.']);
  assert.deepEqual(devWarningLines([{ kind: 'catalog', name: 'main' }]), []);
});

test('RC6-SET-01: a link side reads as table.column, the full name stays in the title', () => {
  assert.equal(linkLabel({ table: 'adr_demos.mkt.guests', column: 'guest_id' }), 'guests.guest_id');
});
