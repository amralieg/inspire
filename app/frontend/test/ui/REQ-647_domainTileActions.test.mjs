// REQ-647: Domains are tiles (5 per row) with a table count, remove / merge / split icons, a big + tile that adds a domain and picks its tables, Remove all, and no "Domain actions" button.
// Merge and split run the real domain code (src/lib/domainsAsk.js); the tile markup is checked in the step source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeDomain, moveTables } from '../../src/lib/domainsAsk.js';

const D = () => [
  { name: 'Orders', tables: ['o1', 'o2', 'o3'], subdomains: [{ name: 'Returns', tables: ['o3'] }, { name: 'Sales', tables: ['o1', 'o2'] }] },
  { name: 'Assets', tables: ['a1'], subdomains: [] },
  { name: 'Finance', tables: ['f1', 'f2'], subdomains: [] },
];
const count = (ds) => ds.reduce((n, d) => n + d.tables.length, 0);

test('REQ-647: the merge icon folds a small domain into another; the tile disappears and no table is lost', () => {
  const out = mergeDomain(D(), 'Assets', 'Finance');
  assert.deepEqual(out.map((d) => d.name), ['Orders', 'Finance']);
  assert.deepEqual(out.find((d) => d.name === 'Finance').tables, ['f1', 'f2', 'a1']);
  assert.equal(count(out), count(D()));
  assert.equal(mergeDomain(D(), 'Assets', 'Nope').length, 3, 'an unknown target changes nothing');
});

test('REQ-647: the split icon moves picked tables to another tile; both tiles\' counts follow and empty subdomains go', () => {
  const out = moveTables(D(), 'Orders', 'Finance', ['o3']);
  assert.deepEqual(out.find((d) => d.name === 'Orders').tables, ['o1', 'o2']);
  assert.deepEqual(out.find((d) => d.name === 'Orders').subdomains.map((s) => s.name), ['Sales'], 'the emptied Returns subdomain is dropped');
  assert.deepEqual(out.find((d) => d.name === 'Finance').tables, ['f1', 'f2', 'o3']);
  assert.equal(count(out), count(D()));
});

test('REQ-647: the step source has 5-per-row tiles, per-tile Remove / Merge / Split icon buttons, a + tile with a table picker, Remove all, and no Domain actions button', () => {
  const src = readFileSync(new URL('../../src/components/startWizard/DomainsStep.jsx', import.meta.url), 'utf8');
  assert.match(src, /data-wiz-domains-grid[^>]*>/);
  assert.match(src, /calc\(\(100%_-_3rem\)\/5\)/, 'five tiles per row');
  for (const l of ['Remove', 'Merge', 'Split']) assert.match(src, new RegExp(`icon\\(\`${l} \\$\\{`), `${l} icon button per tile`);
  assert.match(src, /aria-label="New domain name"/);
  assert.match(src, /Remove all/);
  assert.doesNotMatch(src, /Domain actions/);
});
