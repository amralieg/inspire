// REQ-594c: brand perception and external factors (a new ad campaign, a launch, a season) are kinds of value with their own formula.
// REQ-594d (decision 4A): Databricks Marketplace listings that fit a value factor; Request Access when not installed, read when installed.
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../lib/valueDriversCalc');

const loadMarketplace = () => {
  try { return require('../lib/marketplaceListings'); } catch (err) { assert.fail(`lib/marketplaceListings.js is missing: ${err.message}`); }
};

test('T-594-c-03: brand perception is a driver: customers reached x value per customer x retention uplift', () => {
  const d = C.DEFINITION.drivers.find((x) => x.id === 'brand_perception');
  assert.ok(d, 'brand_perception is in valueDrivers.json');
  assert.equal(C.amountOf('brand_perception', { customers_reached: 10000, value_per_customer: 200, retention_uplift_pct: 2 }), 40000);
});

test('T-594-c-04: an external factor is a driver priced over the months it is active', () => {
  const d = C.DEFINITION.drivers.find((x) => x.id === 'external_factor');
  assert.ok(d, 'external_factor is in valueDrivers.json');
  assert.equal(C.amountOf('external_factor', { base_revenue_per_year: 1200000, uplift_pct: 5, months_active: 6 }), 30000);
});

const LISTINGS = [
  { id: 'l1', name: 'Consumer price index by country', provider: 'Open Stats', keywords: ['inflation', 'prices', 'cpi'], share: 'open_stats_cpi' },
  { id: 'l2', name: 'Weather history daily', provider: 'Sky Data', keywords: ['weather', 'temperature'], share: 'sky_weather' },
  { id: 'l3', name: 'Exchange rates', provider: 'Open Stats', keywords: ['currency', 'fx', 'exchange'], share: 'open_stats_fx' },
];

test('T-594-d-01: listings are ranked by how well they fit the factor; no fit gives none', () => {
  const M = loadMarketplace();
  const got = M.listingsFor({ id: 'inflation', label: 'Inflation', series: 'consumer prices' }, LISTINGS);
  assert.equal(got[0].id, 'l1');
  assert.ok(!got.some((l) => l.id === 'l2'), 'an unrelated listing is not offered');
  assert.deepEqual(M.listingsFor({ id: 'zzz', label: 'Nothing like it' }, LISTINGS), []);
});

test('T-594-d-02: a listing not installed asks for access; an installed one is read from its catalog', () => {
  const M = loadMarketplace();
  assert.equal(M.accessOf(LISTINGS[0], []).state, 'request_access');
  assert.match(M.accessOf(LISTINGS[0], []).url, /marketplace/i, 'Request Access opens the listing page');
  const installed = M.accessOf(LISTINGS[0], [{ name: 'cpi_catalog', share: 'open_stats_cpi' }]);
  assert.equal(installed.state, 'installed');
  assert.equal(installed.catalog, 'cpi_catalog');
});

// REQ-594h: every generated use case gets a value from default assumptions, model or no model, table or no table.
const P = require('../lib/valueCasePlan');
const kindOn = (uc) => {
  assert.equal(typeof P.defaultPlanOf, 'function', 'valueCasePlan.defaultPlanOf is missing');
  const plan = P.defaultPlanOf(uc, []);
  return { plan, on: plan.drivers.filter((d) => d.on).map((d) => d.id) };
};

test('T-594-h-03: the default plan ticks the kind the use case names and prices it from default assumptions', () => {
  const cost = kindOn({ use_case: 'Speed up invoice checks', business_value: 'Cut the hours spent on manual review' });
  assert.deepEqual(cost.on, ['time_saved']);
  assert.equal(cost.plan.model, null);
  assert.equal(cost.plan.basis, 'defaults');
  assert.ok(cost.plan.drivers.find((d) => d.id === 'time_saved').asks.every((a) => Number.isFinite(Number(a.default))), 'every ask has a default');
  assert.deepEqual(kindOn({ use_case: 'Keep more customers', business_value: 'Grow revenue by lowering churn' }).on, ['revenue_uplift']);
  assert.deepEqual(kindOn({ use_case: 'Flag risky orders', business_value: 'Avoid losses from late payments' }).on, ['risk_avoided']);
  assert.ok(kindOn({ use_case: 'Something new', business_value: '' }).on.length >= 1, 'no wording: one kind is still ticked');
});
