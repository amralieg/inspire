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
