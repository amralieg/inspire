// C44 (REQ-808): the executive summary is five labelled paragraphs, answer first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSummaryParas, briefExecSummary, EXEC_LABEL } from '../src/lib/docgen/storyParts.js';

const uc = (id, name, domain, amount, score, feasibility) => ({ id, name, domain, score, feasibility, quality: 'High', statement: `${name} is a problem. More detail.`,
  value: amount === null ? null : { amount, currency: 'USD', text: `$${amount}K` } });
const model = { businessName: 'Acme', summary: ['Acme sells goods and faces rising costs.'], useCases: [
  uc('A1', 'Alpha', 'Sales', 100, 9, 3), uc('A2', 'Beta', 'Ops', 900, 5, 4), uc('A3', 'Gamma', 'Ops', 500, 6, 5), uc('A4', 'Delta', 'Ops', 50, 7, 2), uc('A5', 'Eps', 'Ops', null, 8, 5),
] };
const label = (p) => p.split('.')[0];

test('REQ-808: five labelled paragraphs in order, labels match EXEC_LABEL', () => {
  const p = execSummaryParas(model);
  assert.deepEqual(p.map(label), ['The opportunity', 'The story', 'What go/inspire did', 'Where to start', 'Next step']);
  p.forEach((x) => assert.match(x, EXEC_LABEL));
  assert.match(p[3], /1\. Beta .*2\. Gamma .*3\. Alpha /);
  assert.match(p[4], /Start with Beta/);
});

test('REQ-808: answer first, total value and top-3 share', () => {
  const [o] = execSummaryParas(model);
  assert.match(o, /^The opportunity\. Acme can capture .*a year from 4 AI use cases; the top 3 carry 97% of it/);
});

test('REQ-808: counts sentence', () => {
  assert.match(execSummaryParas(model)[2], /^What go\/inspire did\. go\/inspire produced 5 AI use cases across 2 business domains; 5 of 5 are rated High quality or better\.$/);
});

test('REQ-808: no value leads with the top use case by Inspire Score', () => {
  const p = execSummaryParas({ ...model, useCases: model.useCases.map((u) => ({ ...u, value: null })) });
  assert.match(p[0], /^The opportunity\. Acme has 5 AI use cases; the strongest is Alpha \(go\/inspire Score 9\)\. They cover /);
  assert.match(p[3], /^Where to start\. 1\. Alpha /);
});

test('REQ-808: no summary skips the story, the summary sentence opens the story body', () => {
  assert.deepEqual(execSummaryParas({ ...model, summary: [] }).map(label), ['The opportunity', 'What go/inspire did', 'Where to start', 'Next step']);
  assert.equal(execSummaryParas(model)[1], 'The story. Acme sells goods and faces rising costs.');
});

test('REQ-808: at most 300 words', () => {
  const long = { ...model, useCases: Array.from({ length: 9 }, (_, i) => ({ ...uc(`B${i}`, `Name ${i}`, `Dom ${i}`, 100 + i, 5, 3), statement: `${'word '.repeat(40)}end.` })) };
  assert.ok(execSummaryParas(long).join(' ').split(/\s+/).length <= 300);
});

test('REQ-808: the work sentence names the distinct tables and schemas, and omits them when there are none', () => {
  const t = (id, tables) => ({ ...uc(id, id, 'Ops', 10, 5, 3), tables });
  const w = execSummaryParas({ businessName: 'Acme', useCases: [t('A', ['c.s.orders', 'c.s.items']), t('B', ['c.s.orders']), t('C', ['c.r.users'])] })[1];
  assert.match(w, /^What go\/inspire did\. go\/inspire read the metadata of 2 schemas and drew on 3 tables to produce 3 AI use cases across 1 business domain; 3 of 3 are rated High quality or better\.$/);
  assert.match(w, /read the metadata of 2 schemas/);
  assert.doesNotMatch(execSummaryParas(model)[2], /table|schema/);
});

test('REQ-808: a subset document drops summary sentences naming use cases outside it; a whole-run document is unchanged', () => {
  const summary = ['Acme faces rising costs.', 'Optimize Ginger Pricing could lift margin.', 'Alpha is the quickest win.'];
  const run = [{ name: 'Alpha' }, { name: 'Optimize Ginger Pricing' }];
  const sub = execSummaryParas({ ...model, summary, outside: ['Optimize Ginger Pricing'] });
  assert.equal(sub[1], 'The story. Acme faces rising costs. Alpha is the quickest win.');
  assert.deepEqual(execSummaryParas({ ...model, summary, outside: [] })[1], `The story. ${summary.join(' ')}`);
  assert.equal(run.length, 2);
  assert.deepEqual(execSummaryParas({ ...model, summary: ['Optimize Ginger Pricing is big.'], outside: ['Optimize Ginger Pricing'] }).map(label), ['The opportunity', 'What go/inspire did', 'Where to start', 'Next step']);
});

test('REQ-808: buildDocModel computes the outside names from the run list', async () => {
  const { buildDocModel } = await import('../src/lib/docgen/docModel.js');
  const m = buildDocModel({ businessName: 'Acme', useCases: [{ Name: 'Alpha' }], values: {}, options: {}, summary: ['x'], runUseCases: [{ Name: 'Alpha' }, { Name: 'Beta' }] });
  assert.deepEqual(m.outside, ['Beta']);
  assert.deepEqual(buildDocModel({ businessName: 'Acme', useCases: [{ Name: 'Alpha' }], values: {}, options: {} }).outside, []);
});

test('REQ-808/810: the one-slide short form still tells the opportunity (with its money) and the next step', () => {
  for (const words of [45, 40, 35]) {
    const b = briefExecSummary(execSummaryParas(model), words);
    const opp = b.find((x) => /^The opportunity\. /.test(x)); const next = b.find((x) => /^Next step\. /.test(x));
    assert.match(opp || '', /\$[\d.,]+\w*/, `${words} words: the opportunity keeps its money`);
    assert.match(next || '', /Start with Beta as a first version/, `${words} words: the next step names the first action`);
    assert.match(b.find((x) => /^The story\. /.test(x)) || '', /Acme sells goods and faces rising costs\./, 'the story stays whole');
  }
});

test('REQ-808/810/820: the one-slide short form keeps all five labelled paragraphs within the budget (only "Where to start" may go)', () => {
  const ucs = (n, dom) => Array.from({ length: n }, (_, i) => ({ ...uc(`W${i}`, `Use case number ${i} for the walk`, dom(i), 1000 + i * 100, 5 + (i % 4), 3), tables: [`c.s${i % 3}.t${i}`] }));
  const long = { businessName: 'Acme', summary: ['Acme sells goods across many regions and faces rising costs, so it needs a plan that lasts for years. A second sentence follows with more words.'], useCases: ucs(10, () => 'Sales') };
  const labels = ['The opportunity', 'The story', 'What go/inspire did', 'Where to start', 'Next step'];
  for (const m of [model, long]) for (const words of [60, 50, 45, 40]) {
    const b = briefExecSummary(execSummaryParas(m), words);
    const got = b.map((x) => x.split('. ')[0]);
    for (const l of labels.filter((x) => x !== 'Where to start')) assert.ok(got.includes(l), `${words} words: ${l} is kept (${got})`);
    assert.ok(b.join(' ').split(/\s+/).length <= words, `${words} words: within the budget`);
    if (got.includes('Where to start')) assert.deepEqual(got, labels);
  }
});

// REQ-530 (walkN): one total for the Overview. The summary reads the run's counted total, the same the header and the value map read.
import { runValueTotal } from '../src/lib/runValueTotal.js';
test('REQ-530: the opportunity line uses the run total, not a raw sum', () => {
  const valueTotals = { run: { totals: [{ currency: 'USD', amount: 96400 }] }, use_cases: { A1: { status: 'estimated', currency: 'USD', amount: 60000, counted_amount: 60000 }, A2: { status: 'estimated', currency: 'USD', amount: 90000, counted: false, counted_amount: 0 }, A3: { status: 'calculated', currency: 'USD', amount: 36400, counted_amount: 36400 } } };
  const total = runValueTotal(valueTotals);
  assert.deepEqual(total, { amount: 96400, currency: 'USD', n: 2 });
  const [raw] = execSummaryParas(model);
  const [o] = execSummaryParas(model, { runTotal: total });
  assert.match(o, /a year from 2 AI use cases/);
  assert.match(o, /96[.,]4/);
  assert.notEqual(o, raw);
  assert.equal(runValueTotal({ run: { totals: [] } }), null);
});

test('REQ-1539: the opportunity paragraph is a business read, not only value: the denominator and what the use cases cover', () => {
  const [o] = execSummaryParas({ ...model, useCases: model.useCases.filter((u) => u.value) });
  assert.match(o, /All 4 carry a value estimate\./, 'the denominator when every use case has a value');
  assert.match(o, /The use cases cover Ops \(3\) and Sales \(1\)\./, 'what the use cases cover, by domain with counts');
  const [p] = execSummaryParas(model);
  assert.match(p, /1 use case has no value yet\. The use cases cover Ops \(4\) and Sales \(1\)\./);
});
