// W62 (REQ-806 docs): the numbers in the PDF, the PPTX and the XLSX of one run are the run's numbers and each other's:
// the use case count, the total value, each use case's value, score and name.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages, pageTextLines } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { moneyText } from '../src/lib/valueWizard.js';

const uc = (id, domain, name, score, pr) => ({ No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'S', Statement: `${name} statement.`, Solution: 'A model.', 'Business Value': 'Value.',
  Quality: 'High', 'Quality Score': 4, 'Inspire Score': score, Priority: pr, Value: 4, Feasibility: 3.5 });
const UCS = [uc('AI001UC001', 'Sales', 'Forecast demand', 8.7, 8.9), uc('AI001UC002', 'Sales', 'Price by store', 7.3, 6.1), uc('AI002UC001', 'Ops', 'Spot late suppliers', 6.4, 7.4), uc('AI002UC002', 'Ops', 'Plan shifts', 5.2, 5.5)];
const AMOUNTS = { AI001UC001: 1250000, AI001UC002: 480000, AI002UC001: 92500 }; // the fourth has no value
const VALUES = Object.fromEntries(Object.entries(AMOUNTS).map(([id, amount]) => [id, { amount, currency: 'USD', status: 'estimated', verb: '', story: '', yearly: [], factors: [] }]));
const TOTAL = Object.values(AMOUNTS).reduce((a, b) => a + b, 0);
const BASE = { businessName: 'Acme', useCases: UCS, values: VALUES, summary: ['Acme sells things.'], foundations: [], language: 'English', date: '2026-12-05' };
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, '&');

async function artifacts(ARGS = BASE) {
  const pdf = agentPdfPages(ARGS).flatMap((p) => pageTextLines(p.svg)).join('\n');
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const pptx = unxml((await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')))).join('\n').replace(/<[^>]+>/g, '\n'));
  const m = buildDocModel({ businessName: 'Acme', useCases: ARGS.useCases, values: ARGS.values, options: defaultDocOptions('English') });
  const blob = await buildXlsx({ ...m, nova: null }, ['id', 'name', 'domain', 'inspire_score', 'value'], null, ARGS.useCases, [], [], 'xlsx');
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await blob.arrayBuffer());
  const cells = (name) => { const out = []; wb.getWorksheet(name).eachRow((r) => r.eachCell((c) => out.push(typeof c.value === 'number' && c.numFmt === '0.0' ? c.value.toFixed(1) : String(c.value?.result ?? c.value ?? '')))); return out; };
  return { pdf, pptx, xlsx: cells('Use cases').concat(cells('Summary'), cells('By domain')).join('\n'), summary: cells('Summary'), rows: wb.getWorksheet('Use cases') };
}

test('every use case name, score and value is in the PDF, the PPTX and the XLSX', async () => {
  const a = await artifacts();
  for (const u of UCS) {
    const score = Number(u['Inspire Score']).toFixed(1);
    for (const [kind, text] of [['pdf', a.pdf], ['pptx', a.pptx], ['xlsx', a.xlsx]]) {
      assert.ok(text.includes(u.Name), `${kind} has the name ${u.Name}`);
      assert.ok(text.includes(score), `${kind} has the score ${score} of ${u.Name}`);
    }
    const amount = AMOUNTS[u.No];
    if (!amount) continue;
    for (const [kind, text] of [['pdf', a.pdf], ['pptx', a.pptx], ['xlsx', a.xlsx]]) assert.ok(text.includes(moneyText('USD', amount)), `${kind} has the value ${moneyText('USD', amount)} of ${u.Name}`);
  }
});

test('the total value and the use case count agree across the three files', async () => {
  const a = await artifacts();
  const total = moneyText('USD', TOTAL);
  for (const [kind, text] of [['pdf', a.pdf], ['pptx', a.pptx], ['xlsx', a.xlsx]]) assert.ok(text.includes(total), `${kind} has the total ${total}`);
  const at = (label) => { const i = a.summary.indexOf(label); return a.summary[i + 1]; };
  assert.equal(at('Use cases'), String(UCS.length));
  assert.equal(at('Total value'), total);
  assert.equal(a.rows.rowCount - 1, UCS.length, 'one XLSX row per use case');
  for (const [kind, text] of [['pdf', a.pdf], ['pptx', a.pptx]]) assert.match(text, new RegExp(`\\b${UCS.length}\\b`), `${kind} states the count ${UCS.length}`);
  for (const [kind, text] of [['pdf', a.pdf], ['pptx', a.pptx]]) assert.match(text, new RegExp(`\\b${Object.keys(AMOUNTS).length} of ${UCS.length}\\b`), `${kind} states how many use cases have a value`);
});

test('a large run with a value-less case and a second currency: nothing printed disagrees with the run', async () => {
  const many = [], vals = {};
  for (let i = 1; i <= 40; i += 1) {
    const id = `AI001UC${String(i).padStart(3, '0')}`;
    many.push({ ...uc(id, i % 2 ? 'Sales' : 'Ops', `Case number ${i} x`, 9 - i * 0.1, 5) });
    if (i % 5) vals[id] = { amount: 10000 * i + 7, currency: i === 3 ? 'EUR' : 'USD', status: 'estimated', verb: '', story: '', yearly: [], factors: [] };
  }
  const args = { ...BASE, useCases: many, values: vals };
  const a = await artifacts(args);
  const usd = Object.values(vals).filter((v) => v.currency === 'USD').reduce((s, v) => s + v.amount, 0);
  const known = new Set([...Object.values(vals).map((v) => moneyText(v.currency, v.amount)), moneyText('USD', usd), ...['Sales', 'Ops'].map((d) => moneyText('USD', many.filter((u) => u['Business Domain'] === d).reduce((t, u) => t + (vals[u.No]?.currency === 'USD' ? vals[u.No].amount : 0), 0)))]); // the total and each domain's sum
  for (const u of many) {
    const score = Number(u['Inspire Score']).toFixed(1);
    for (const [kind, text] of [['pdf', a.pdf], ['pptx', a.pptx], ['xlsx', a.xlsx]]) { assert.ok(text.includes(u.Name), `${kind} name ${u.Name}`); assert.ok(text.includes(score), `${kind} score ${score}`); }
    const v = vals[u.No];
    if (v) for (const [kind, text] of [['pdf', a.pdf], ['xlsx', a.xlsx]]) assert.ok(text.includes(moneyText(v.currency, v.amount)), `${kind} value of ${u.Name}`);
  }
  for (const [kind, text] of [['pdf', a.pdf], ['pptx', a.pptx], ['xlsx', a.xlsx]]) assert.ok(text.includes(moneyText('USD', usd)), `${kind} total`);
  // the PPTX details the top cases only, but every amount it prints is one of the run's
  for (const m of a.pptx.matchAll(/(?:^|\s)([$\u20AC][\d.,]+[KMB]?)(?=\s|$)/gm)) assert.ok(known.has(m[1]), `pptx amount ${m[1]} is the run's`);
});
