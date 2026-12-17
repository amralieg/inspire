// RC3-W4b-02/03 (rc.3 run feedback 04) + T-DOC-13: no document kind prints table names, joins, a schema, a "Shared data foundations" page or a placeholder.
// Generic fixture, no business names. The same use cases go through the brief PDF, the PPTX and the strategy PDF; the business sentences stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { strategyPagesSvg } from '../src/lib/strategyDoc.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const flat = (svg) => String(svg).replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const uc = (id, extra = {}) => ({
  No: id, Name: 'Reduce stock waste', usecase: 'Reduce stock waste', 'Business Domain': 'Operations', Subdomain: 'Planning', type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: 'Waste is high. UNKNOWN FROM METADATA. Stores over-order.',
  Solution: "Forecasts demand using the 'samples.bakehouse' schema, so ordering matches sales. It joins sales_transactions with sales_customers on customerID.",
  'Business Value': 'Cuts waste from samples.bakehouse.sales_transactions by a third. Saves money.',
  Beneficiary: 'Operations Manager', Sponsor: 'COO',
  'Business Priority Alignment': '[ASSUMPTION inferred from the name only] Priorities include lower waste. UNKNOWN FROM METADATA.',
  'Strategic Goals Alignment': 'Grow Margin', 'Tables Involved': 'samples.bakehouse.sales_transactions, samples.bakehouse.sales_customers',
  Quality: 'High', 'Quality Score': 4, 'Inspire Score': 8, Priority: 8, Value: 4, Feasibility: 4, ...extra,
});
const ARGS = {
  businessName: 'Acme', summary: ['Acme sells through stores.'], values: {}, language: 'English', date: '2026-11-30',
  useCases: [uc('N01-U01'), uc('N02-U01')],
  foundations: [{ id: 'F1', name: 'Sales core', tables: ['samples.bakehouse.sales_transactions', 'samples.bakehouse.sales_customers'], joins: [{ left: 'sales_transactions.customerID', right: 'sales_customers.customerID' }], use_cases: ['N01-U01', 'N02-U01'], use_case_count: 2 }],
};
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const pptxText = async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const xmls = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  return xmls.map((x) => unxml([...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' '))).join(' ');
};
const texts = async () => ({
  brief: agentPdfPages(ARGS).map((p) => flat(p.svg)).join(' '),
  strategy: strategyPagesSvg(ARGS).map(flat).join(' '),
  pptx: await pptxText(),
});

test('RC3-W4b-02/03: brief, deck and strategy print no placeholder, table, schema, join or foundations page, and keep the business sentences', async () => {
  for (const [kind, t] of Object.entries(await texts())) {
    assert.ok(t.length > 200, `${kind} has text`);
    assert.doesNotMatch(t, /UNKNOWN FROM METADATA|ASSUMPTION/, kind);
    assert.doesNotMatch(t, /Shared data foundations|samples\.bakehouse|bakehouse/, kind);
    assert.doesNotMatch(t, /sales_transactions|sales_customers|sales transactions|customerID|\w+\.\w+ = \w+\.\w+/, kind);
    assert.match(t, /Waste is high\./, kind);
    assert.match(t, /Stores over-order\./, kind);
    assert.match(t, /ordering matches sales/, kind);
    assert.match(t, /Saves money\./, kind);
  }
});

test('RC3-W4b-02: a sentence naming a schema is dropped whole, never left as a fragment', async () => {
  const { plainDocText } = await import('../src/lib/docgen/docText.js');
  const out = plainDocText("Bakeries focus on loyal customers. The 'samples.bakehouse' schema suggests a priority around operational data. Waste is the top cost.");
  assert.equal(out, 'Bakeries focus on loyal customers. Waste is the top cost.');
});

test('RC11K3-K12-03: no raw "(assumption:" or "(estimate:" marker reaches a document', async () => {
  const { plainDocText } = await import('../src/lib/docgen/docText.js');
  const out = plainDocText('Saves $5K a year (assumption: uplift of 5%) and [ESTIMATE: depends on `col`] and (missing data: cost).');
  assert.doesNotMatch(out, /\b(assumption|estimate|missing data):/i);
  assert.match(out, /\(assuming uplift of 5%\)/);
});

test('REQ-806: document text with a marker or schema sentence and a long tail with no sentence mark is linear and drops the sentence', async () => {
  const { plainDocText } = await import('../src/lib/docgen/docText.js');
  const tail = 'select 1 '.repeat(22222);
  const t = Date.now();
  const a = plainDocText('Col is UNKNOWN FROM METADATA. ' + tail);
  const b = plainDocText('Fine. ' + tail + 'a.b schema');
  assert.ok(Date.now() - t < 500, `docText took ${Date.now() - t} ms`);
  assert.equal(a.trim(), tail.trim());
  assert.ok(b.startsWith('Fine.'));
});

test('REQ-806: a 20 KB whitespace run before a long marker or schema sentence is linear in document text', async () => {
  const { plainDocText } = await import('../src/lib/docgen/docText.js');
  const t = Date.now();
  const a = plainDocText('a.' + ' '.repeat(20000) + 'b'.repeat(20000) + '. UNKNOWN FROM METADATA.');
  const b = plainDocText('a.' + ' '.repeat(20000) + 'b'.repeat(20000) + ' x.y schema');
  assert.ok(Date.now() - t < 500, `docText took ${Date.now() - t} ms`);
  assert.doesNotMatch(a, /UNKNOWN/);
  assert.doesNotMatch(b, /schema/);
});

test('REQ-806: a marker sentence after an [ASSUMPTION] tag, or after another marker sentence, goes too', async () => {
  const { plainDocText } = await import('../src/lib/docgen/docText.js');
  assert.equal(plainDocText('[ASSUMPTION: 5%] Revenue UNKNOWN FROM METADATA. Rest.'), ' Rest.');
  assert.equal(plainDocText('Col A is UNKNOWN FROM METADATA. Col B is UNKNOWN FROM METADATA. Keep this.'), ' Keep this.');
});

test('REQ-806: a 100 KB whitespace run before a schema phrase and a 20 KB tail are linear in document text', async () => {
  const { plainDocText } = await import('../src/lib/docgen/docText.js');
  const ws = ' '.repeat(100000);
  const t = Date.now();
  const a = plainDocText('a.' + ws + 'b x.y schema');
  const b = plainDocText('Fine' + ws + 'in x.y schema. Next.');
  const c = plainDocText('Keep. Col is UNKNOWN FROM METADATA ' + 'select 1 '.repeat(2300));
  assert.ok(Date.now() - t < 500, `docText took ${Date.now() - t} ms`);
  assert.doesNotMatch(a, /schema/);
  assert.equal(b, 'Fine. Next.');
  assert.equal(c, 'Keep.');
});
