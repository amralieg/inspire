// c32_doc1 (REQ-561, T-DOC-13, RC7W-W5-01): the infographic use case page never prints table names, as chips or in the flow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { storyPage } from '../src/lib/docgen/designs/infog/useCase.js';

test('the infographic story page prints no table name and has no Data used box', () => {
  const row = { No: 'P01-U01', Name: 'Predict late deliveries', 'Business Domain': 'Logistics', Statement: 'Planners cannot see late deliveries.', Solution: 'A model flags late deliveries.',
    'Analytics Technique': 'Classification', 'Tables Involved': 'main.sales.orders, main.sales.customers' };
  for (const orientation of ['landscape', 'portrait']) {
    const { svg } = storyPage(row, { orientation });
    for (const bad of ['orders', 'customers', 'Data used', 'data-table', 'data-box="data"']) assert.ok(!svg.includes(bad), `${orientation}: must not print "${bad}"`);
  }
});

// T-593-D13-01 / T-593-F-01: the boxes read Problem/Opportunity, Solution, Benefits, Value; no raw metric name; the header never prints a sentence cut short.
test('the infographic story page has the Problem/Opportunity, Solution, Benefits and Value boxes', () => {
  const row = { No: 'P01-U01', Name: 'Suggest products', Statement: 'Shoppers leave because the shop does not suggest the products they are statistically likely to buy next.', Solution: 'A model suggests items.',
    'Business Value': 'Bigger baskets. At stake: $691.2K a year.', KPIs: [{ name: 'count_distinct of product' }], Sponsor: 'CFO', Beneficiary: 'Planner' };
  const { svg } = storyPage(row, { value: { amount: 691200, currency: 'USD' } });
  const boxes = [...svg.matchAll(/data-box="(\w+)"/g)].map((m) => m[1]);
  for (const b of ['problem', 'solution', 'benefits', 'value']) assert.ok(boxes.includes(b), b);
  const text = svg.replace(/<[^>]+>/g, '|');
  assert.match(text, /PROBLEM\/OPPORTUNITY/); assert.match(text, /BENEFITS/); assert.ok(!/count_distinct/.test(text), 'no raw metric name');
  assert.ok(!text.includes('statistically likely|'), 'the header problem line is whole or left out');
});

// C38-C03ar1-02: a KPI whose text does not fit is left out with its icon, never an icon beside empty text.
test('the infographic KPIs box never draws an icon with no text', () => {
  const long = 'sum of ' + 'extraordinarilylongmetricnamewithoutanybreak'.repeat(4);
  const row = { No: 'P01-U01', Name: 'Mix', Statement: 'Stores sell a different mix.', KPIs: [{ name: 'sum of quantity' }, { name: long }, { name: 'average basket' }] };
  const { svg } = storyPage(row, {});
  const parts = svg.split('data-kpi=').slice(1); parts.slice(0, -1).forEach((g) => assert.match(g, /<text /, 'every KPI icon has its text'));
  assert.ok(!svg.includes('extraordinarilylong'), 'the unfit KPI is not drawn');
  assert.equal((svg.match(/data-kpi=/g) || []).length, 2);
});

// RC7W-W5-02 (REQ-632: run Download hands the bytes to the browser, nothing is saved to the run folder): the panel must not claim "Not made yet".
test('the Documents panel says files are made on download, not a bare "Not made yet"', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/components/results/ResultsOverview.jsx', import.meta.url), 'utf8');
  assert.ok(!src.includes('>Not made yet.</p>'));
  assert.ok(src.includes('Download makes the file on request'));
});

// RC7W-W5-03: the review step names the Excel like the run Download does (session business name, else the run's results business name), never "Inspire_" when the run has a name.
test('the Generate docs dialog gets the same business name the run Download uses', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync(new URL('../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  const dl = readFileSync(new URL('../src/lib/docgen/runDownload.js', import.meta.url), 'utf8');
  assert.match(dl, /runBusiness\(session\) \|\| results\?\.business_name/);
  assert.match(page, /businessName=\{runBusiness\(selectedSession\) \|\| results\?\.business_name/);
});

// C38-C03ar1-02: a raw aggregate KPI name (old runs) reads as words in the KPIs box.
test('the infographic KPIs box turns a raw aggregate name into words', () => {
  const row = { No: 'P01-U01', Name: 'Mix', Statement: 'Stores sell a different mix.', KPIs: [{ name: 'sum of totalprice' }, { name: 'count_distinct of product' }, { name: 'sum of quantity' }] };
  const text = storyPage(row, {}).svg.replace(/<[^>]+>/g, '|');
  for (const raw of ['sum of', 'totalprice', 'count_distinct']) assert.ok(!text.includes(raw), `no raw "${raw}"`);
  for (const ok of ['Total price', 'Number of distinct product', 'Total quantity']) assert.ok(text.includes(ok), ok);
});
