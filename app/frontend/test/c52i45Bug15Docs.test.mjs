// C52-I45 (BUG-15 leak, REQ-503, D-C51-16, D-C51-19): the Word doc and the PDF (brief pages, infographic, agent PDF) of a translated run carry no English compact money.
// Value stories, factor formulas, the summary and the totals come in English with "$23M"; each is read through the document language notation.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { briefPagesSvg, infographicSvg } from '../src/lib/docgen/docSvg.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { agentPdfSvgs } from '../src/lib/docgen/agentPdf.js';
import { UCS, mkValues, SUMMARY } from './req526c_fixture.mjs';

const PNG = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
const chartPng = async () => PNG;
const EN = /\$\s?\d[\d.,]*\s?[KMB]\b/g;
const plain = (s) => String(s).replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
const zipText = async (bytes) => { const z = await JSZip.loadAsync(bytes); return (await Promise.all(Object.keys(z.files).filter((n) => /\.xml$/.test(n)).map((n) => z.file(n).async('string')))).join(' '); };
const story = '$23M a year, mostly from Waste (70%); $50.7M over three years, $3.8B at scale, $200K now.';
const formula = '8,352 times a year × $42.6M of spend a year × $2.1M of revenue a year';
const values = Object.fromEntries(Object.entries(mkValues()).map(([k, v], i) => [k, { ...v, amount: [23e6, 50.7e6, 3.8e9, 200e3, 16.8e6][i % 5], story, factors: [{ name: 'Waste', share: 0.7, formula }] }]));
const summary = { ...SUMMARY, text: 'Worth $23M a year, $50.7M in total.' };
const themes = ['original', 'editorial_ink', 'bold', 'consulting'].map((id) => resolveTheme(id, 'databricks', '', 'light'));
const blocks = ['use_case_story', 'value_story', 'value_projection', 'inspire_score', 'data_used', 'disclaimer'];

for (const language of ['Arabic', 'Japanese', 'French']) {
  const m = buildDocModel({ businessName: 'Acme Bakes', useCases: UCS, values, summary, options: { ...defaultDocOptions(language), blocks }, language });
  const agentArgs = { businessName: 'Acme Bakes', useCases: UCS, values, summary, foundations: [], language, date: '2026-12-08' };
  const hits = (t) => [...new Set(plain(t).match(EN) || [])];
  test(`BUG-15: ${language} DOCX carries no English compact money`, async () => {
    const found = {};
    for (const th of themes) { const h = hits(await zipText(await buildDocx(m, th, { chartPng }))); if (h.length) found[th.design || th.id] = h; }
    assert.deepEqual(found, {});
  });
  test(`BUG-15: ${language} PDF carries no English compact money`, () => {
    const found = {};
    const add = (n, t) => { const h = hits(t); if (h.length) found[n] = h; };
    for (const th of themes) { add(`brief ${th.design}`, briefPagesSvg(m, th).join(' ')); add(`infographic ${th.design}`, infographicSvg(m, th)); }
    add('agent pdf', agentPdfSvgs(agentArgs).join(' '));
    assert.deepEqual(found, {});
  });
}

// REQ-C47-CUJ-B-BUG-15: a language given as an ISO code ('he', 'ar') reads money in its notation, as its name does; the dialog preview draws in the chosen language.
for (const language of ['he', 'ar']) {
  test(`BUG-15: infographic of language code ${language} carries no English compact money`, () => {
    const m = buildDocModel({ businessName: 'Acme Bakes', useCases: UCS, values: mkValues(), summary: SUMMARY, options: defaultDocOptions(language), language });
    assert.deepEqual([...new Set(plain(infographicSvg(m, themes[0])).match(EN) || [])], []);
  });
}
test('BUG-15: the dialog preview passes the document language to infographicFor', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/components/GenerateDocsDialog.jsx', import.meta.url), 'utf8');
  assert.match(src.match(/infographicFor\([^\n]*/)[0], /language/);
});

// REQ-C47-CUJ-B-BUG-15 (b15): every chart/story site takes the document language as an argument; the ambient withDocLanguage must not decide.
{
  const { withDocLanguage } = await import('../src/lib/valueWizard.js');
  const { ucFacts, ucChartSvg, portfolioChartSvg } = await import('../src/lib/docgen/designs/ucCharts.js');
  const { domainsListOf } = await import('../src/lib/docgen/storyParts.js');
  const { docValuesOf } = await import('../src/lib/docgen/docValues.js');
  const { renderInfographic } = await import('../src/lib/docgen/designs/infographic.js');
  const UC = { id: 'u1', name: 'Churn', domain: 'Sales', score: 7, value: { amount: 25.4e6, currency: 'USD', yearly: [{ year: 1, likely: 12.5e6 }, { year: 2, likely: 25.4e6 }] } };
  const EN_MONEY = /\$\s?\d[\d.,]*\s?[KMB]\b/;
  const ambientEnglish = (fn) => withDocLanguage('English', fn);
  const FR = 'French';
  test('BUG-15 b15: ucCharts.js:38 ucFacts valueText follows the explicit language', () => {
    assert.doesNotMatch(ambientEnglish(() => ucFacts(UC, FR)).valueText, EN_MONEY);
  });
  test('BUG-15 b15: ucCharts.js:280 value-years bars follow the explicit language', () => {
    assert.doesNotMatch(plain(ambientEnglish(() => ucChartSvg('value-years', UC, { language: FR }))), EN_MONEY);
  });
  test('BUG-15 b15: ucCharts.js:327 domain-value rows follow the explicit language', () => {
    assert.doesNotMatch(plain(ambientEnglish(() => portfolioChartSvg('domain-value', [UC], { language: FR }))), EN_MONEY);
  });
  test('BUG-15 b15: storyParts.js:37 domain value text follows the explicit language', () => {
    assert.doesNotMatch(ambientEnglish(() => domainsListOf([UC], FR))[0].value.text, EN_MONEY);
  });
  test('BUG-15 b15: infog/useCase.js:33,37 story infographic value follows the explicit language', () => {
    const svg = ambientEnglish(() => renderInfographic({ No: 'u1', Name: 'Churn' }, { scenario: 'story', value: UC.value, language: FR }).svg);
    assert.doesNotMatch(plain(svg), EN_MONEY);
    const yearsOnly = ambientEnglish(() => renderInfographic({ No: 'u1', Name: 'Churn' }, { scenario: 'story', value: { currency: 'USD', yearly: UC.value.yearly }, language: FR }).svg);
    assert.doesNotMatch(plain(yearsOnly), EN_MONEY);
  });
  test('BUG-15 b15: docValues.js:26 ledger story follows the explicit language', () => {
    const byId = { u1: { yearly: { currency: 'USD', total: { amount: 25.4e6, unit: 'USD' }, parts: [{ id: 'a', label: 'Savings', amount: 25.4e6 }] } } };
    assert.doesNotMatch(ambientEnglish(() => docValuesOf({ byId, language: FR })).u1.story, EN_MONEY);
  });
}
