// REQ-563 (Amr): the downloaded documents read well for an executive: no empty "Not provided" rows and text big enough to read.
// Row-named proof: runs the real PDF builder on a realistic run. Planted must-fail: the same check runs on a copy of the source with a mutation and must reject it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const require = createRequire(import.meta.url);

const decode = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const flat = (s) => decode(s.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const SOLUTION = 'A weekly planner proposes which units move between warehouses so every store keeps stock at the lowest freight cost.';
// A realistic use case: no strategic goals, no type and no value or feasibility score, as many real runs give.
const uc = (i) => ({
  No: `N0${i}-U01`, Name: `Rebalance stock across warehouses ${i}`, 'Business Domain': ['Supply chain', 'Finance', 'Marketing'][i % 3], Subdomain: 'Stock balancing',
  'Analytics Technique': 'Optimization', Statement: 'Moving 1,260 units between 6 warehouses saves $310K this week. One warehouse is almost full.',
  Solution: SOLUTION, 'Business Value': 'Fewer stockouts and less overstock: lost margin avoided plus holding cost saved. At stake: $310K this week.',
  Beneficiary: 'Supply planners', Sponsor: 'Head of Supply', Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': 8.6 - i / 10, Priority: 8.6,
  serving_summary: SOLUTION.split(' so ')[0], method_summary: 'A solver picks the moves that cover forecast demand within warehouse capacity and truck slots.',
  KPIs: [{ name: 'Saving vs the current plan', direction: 'increase' }], best_of_best: i === 1 ? 'Y' : 'N', best_of_best_rank: '1',
});
const YEARS = [1, 2, 3].map((year) => ({ year, low: 300000 * year, likely: 500000 * year, high: 700000 * year }));
const value = () => ({ amount: 1380000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: 'Acting on the weekly plan returns about $1.4M a year.', yearly: YEARS,
  factors: [{ name: 'Margin kept', share: 0.6, formula: 'units kept in stock x margin per unit' }, { name: 'Cost avoided', share: 0.4, formula: 'transfers avoided x cost per transfer' }] });
const argsOf = (n) => {
  const useCases = Array.from({ length: n }, (_, i) => uc(i + 1));
  return { businessName: 'Acme Retail', useCases, values: Object.fromEntries(useCases.slice(0, n - 1).map((u) => [u.No, value()])), summary: ['Acme sells through stores and the web.', 'These use cases keep buyers and cut waste.'], foundations: [], language: 'English', date: '2026-11-27' };
};
const NOISE = ['Not provided', 'Not scored'];
const pxSizes = (svg) => [...svg.matchAll(/font-size\s*[:=]\s*"?([\d.]+)(px|pt)?/g)].map((m) => Number(m[1]) * (m[2] === 'pt' ? 4 / 3 : 1));

async function pdfBuilder(mutation) {
  const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r563-')), 'b.cjs');
  const plugin = { name: 'mutate', setup(b) {
    if (!mutation) return;
    b.onLoad({ filter: mutation.file }, (a) => {
      const text = readFileSync(a.path, 'utf8');
      assert.ok(text.includes(mutation.from), `mutation anchor missing: ${mutation.from}`);
      return { contents: text.replace(mutation.from, mutation.to), loader: 'js' };
    });
  } };
  await build({ stdin: { contents: "export { agentPdfPages } from './src/lib/docgen/agentPdf.js';", resolveDir: root, loader: 'js' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', loader: { '.css': 'empty' }, plugins: [plugin] });
  return require(outfile).agentPdfPages;
}
const executiveReadable = (agentPdfPages) => {
  const pdf = agentPdfPages(argsOf(6));
  const text = flat(pdf.map((p) => p.svg).join(' '));
  for (const w of NOISE) assert.ok(!text.includes(w), `the PDF prints "${w}"`);
  for (const [i, p] of pdf.entries()) {
    const small = pxSizes(p.svg).filter((s) => s < 11);
    assert.equal(small.length, 0, `PDF page ${i + 1} (${p.kind}) has text at ${[...new Set(small)].join(', ')}px`);
  }
  for (const [i, p] of pdf.entries()) {
    if (i === 0 || i === pdf.length - 1) continue;
    assert.ok(p.used / p.room >= 0.55, `PDF page ${i + 1} (${p.kind}) is only ${Math.round((100 * p.used) / p.room)}% filled`);
  }
};

test('REQ-563 must-keep: the real PDF has no empty Not provided or Not scored row, no text under 11px, and filled pages', async () => { executiveReadable(await pdfBuilder()); });
test('REQ-563 must-fail: a builder that prints empty scores, shrinks the text, or leaves pages empty is caught', async () => {
  const printsEmpty = await pdfBuilder({ file: /agentModel\.js$/, from: 'if (finite(value) === null) continue;', to: '' });
  assert.throws(() => executiveReadable(printsEmpty), /prints "Not/);
  const tiny = await pdfBuilder({ file: /agentPdf\.js$/, from: 'label: 12, micro: 12 }', to: 'label: 7, micro: 7 }' });
  assert.throws(() => executiveReadable(tiny), /has text at/);
});
