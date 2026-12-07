// W83 (T-593-D6-01): across run shapes (1..40 use cases, valued or not, long or short names and summaries, EUR and USD, with and without foundations) no slide holds more than 60 words as the walk counts them.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const LONGN = 'Predict and prevent delinquent retail and commercial account losses across every region and product line before collections begin';
const LONGS = 'Teams cannot see late accounts early enough, so losses grow before anyone acts, and by the time a collector calls the customer the balance has already moved on, which makes every recovery slower and more costly than it needs to be.';
const doms = ['Lending', 'Retail Banking and Wealth Management Services', 'Treasury and Markets', 'Operations', 'Risk and Compliance'];
const uc = (i, long) => ({ No: `N0${1 + (i % 5)}-U${String(1 + i).padStart(2, '0')}`, Name: long ? `${LONGN} ${i}` : `Recover accounts ${i}`, usecase: long ? `${LONGN} ${i}` : `Recover accounts ${i}`,
  'Business Domain': doms[i % 5], Subdomain: long ? 'Collections and recoveries management operations' : 'Collections', type: 'Risk', 'Analytics Technique': 'Forecasting',
  Statement: long ? LONGS : 'Late accounts show up too late.', Solution: long ? LONGS : 'A model scores accounts daily.', 'Business Value': long ? LONGS : 'Collectors act sooner.',
  Quality: 'High', 'Quality Score': 4, 'Inspire Score': 8, 'Financial Benefits': long ? [LONGS, LONGS] : ['Lower write-offs'], 'Non-Financial Benefits': long ? [LONGS] : ['Calmer mornings'],
  KPIs: [{ name: 'Waste rate', direction: 'decrease', unit: '%' }], 'Measures of Success': long ? [LONGS] : ['Error under 15%'], Foundations: ['F1'], notebook_path: `/Workspace/out/${i}.ipynb`,
  ...(i % 7 === 3 ? { elite_status: 'DOMAIN_COVERAGE_PICK', coverage_pick_reason: 'no use case above the bar' } : {}) });
const Y = (n) => [1, 2, 3].map((k) => ({ year: k, low: n * k * 0.6, likely: n * k, high: n * k * 1.4 }));
const valuesOf = (ucs, cur, long) => Object.fromEntries(ucs.map((u, i) => [u.No, { amount: 1234567 * (i + 1), yearly: Y(1234567 * (i + 1)), currency: cur, status: i % 2 ? 'estimated' : 'calculated', verb: 'CUT COST', story: long ? LONGS : '',
  factors: long ? [{ name: 'Analyst time saved on manual customer segmentation', share: 0.3 }, { name: 'Revenue lift from targeted campaigns and offers', share: 0.3 }, { name: 'Retention gain from segment-specific outreach', share: 0.4 }] : [{ name: 'Waste', share: 1 }] }]));
const FOUND = [{ id: 'F1', name: 'Orders and customers', tables: ['main.s.orders', 'main.s.customers'], use_case_count: 3, joins: [{ left: 'main.s.orders.customer_id', right: 'main.s.customers.id' }], use_cases: [] }];
const unesc = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const slideWords = async (args) => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(args)); const out = [];
  for (const f of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    const xml = await zip.file(f).async('string');
    const kind = (xml.match(/name="(slide:[^"]*)"/) || [])[1];
    const shapes = [...xml.matchAll(/<p:txBody>([\s\S]*?)<\/p:txBody>/g)].map((b) => [...b[1].matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map((p) => [...p[1].matchAll(/<a:t>([^<]*)<\/a:t>|<a:br\/>/g)].map((t) => (t[1] === undefined ? '\n' : unesc(t[1]))).join('')).join('\n'));
    out.push([kind, shapes.join(' ').split(/\s+/).filter(Boolean).length]);
  }
  return out;
};
const SUMS = { short: ['Acme lends.'], long: ['Acme runs retail and commercial lending across many regions, where margins move daily and risk moves faster.', 'Forecasting and pricing are the first moves, then collections and fraud follow once the data is confirmed.', 'Every region reports through one shared ledger and one shared risk model.'] };
for (const n of [1, 2, 5, 12, 16, 25, 40]) for (const long of [false, true]) for (const val of ['none', 'USD', 'EUR']) {
  test(`${n} use cases, ${long ? 'long' : 'short'} text, value ${val}: no slide over 60 words`, async () => {
    const useCases = Array.from({ length: n }, (_, i) => uc(i, long));
    const over = (await slideWords({ businessName: long ? 'Acme International Holdings and Partners' : 'Acme', useCases, values: val === 'none' ? {} : valuesOf(useCases, val, long), summary: SUMS[long ? 'long' : 'short'], foundations: long ? FOUND : [], language: 'English', date: '2026-11-26' })).filter(([, w]) => w > 60);
    assert.deepEqual(over, []);
  });
}
