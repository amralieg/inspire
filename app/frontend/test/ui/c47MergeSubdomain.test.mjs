// C47-CUJ-B-BUG-01: "Merge into <domain>" on the Review step must produce plans the launch route accepts.
// Live walk: POST /api/inspire/runplans/launch -> 400
// "Run 1 is not a valid plan: plan.subdomains[1] has the wrong shape; plan.subdomains[2] has the wrong shape."
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mergeDomains, planRuns, toPlanObjects } from '../../src/lib/runPlanner.js';

const schema = JSON.parse(fs.readFileSync(new URL('../../../shared/run_plan.schema.json', import.meta.url), 'utf8'));
const SUB = new RegExp(schema.properties.subdomains.items.pattern);
const t = (n) => `c.s.t${n}`;
const range = (a, b) => Array.from({ length: b - a }, (_, i) => t(a + i));

// A domain with subdomains (the merge target) and two small one-word domains without subdomains.
const input = {
  hubs: [],
  domains: [
    { name: 'Sales', signal: 9, subdomains: [{ name: 'Retail Sales', tables: range(0, 6) }, { name: 'Franchise Sales', tables: range(6, 10) }] },
    { name: 'Customer', signal: 2, tables: range(10, 12) },
    { name: 'Product', signal: 1, subdomains: [{ name: 'Product Catalog', tables: range(12, 13) }] },
  ],
};

const plansAfter = (domains) => toPlanObjects(planRuns(domains), { sessionId: 'c47b', plannedAt: '2026-12-07T21:00:00Z' });

test('C47-CUJ-B-BUG-01: merging small domains into a domain with subdomains keeps every subdomain name valid for launch', () => {
  const merged = mergeDomains(mergeDomains(input, 'Customer', 'Sales'), 'Product', 'Sales');
  for (const plan of plansAfter(merged)) {
    for (const [i, s] of (plan.subdomains || []).entries()) assert.match(s, SUB, `plan ${plan.domain} subdomains[${i}] = ${JSON.stringify(s)}`);
  }
});

test('C47-CUJ-B-BUG-01: no table is lost or duplicated by the merge', () => {
  const merged = mergeDomains(mergeDomains(input, 'Customer', 'Sales'), 'Product', 'Sales');
  const sales = merged.domains.find((d) => d.name === 'Sales');
  const tables = [...(sales.tables || []), ...sales.subdomains.flatMap((s) => s.tables)];
  assert.deepEqual([...new Set(tables)].sort(), range(0, 13).sort());
  assert.equal(new Set(tables).size, tables.length);
  assert.deepEqual(merged.domains.map((d) => d.name), ['Sales']);
});
