// C28 (REQ-563, REQ-564): document polish. Index ids fit, no mid-word breaks in the index, the Word priority matrix has its dots,
// and no data chart in the PDF, Word or infographic is empty. Fails on e82890e99.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages, linesOf, PDF_INDEX_W } from '../src/lib/docgen/agentPdf.js';
import { buildAgentModel, DOC_INDEX_COLUMNS } from '../src/lib/docgen/agentModel.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { infographicSvg } from '../src/lib/docgen/docSvg.js';
import { splitInfographic } from '../src/lib/docgen/designs/panelTiles.js';
import { portfolioChartSvg, ucChartSvg } from '../src/lib/docgen/designs/ucCharts.js';
import { ARGS } from './c27x_fixture.mjs';

const CW = 680; const SMALL = 12; // the PDF's content width and its small text size (agentPdf.js)
const am = buildAgentModel(ARGS);
const colPx = (w) => CW * w - 12; // column width less the cell padding

test('P1: every index row\'s id fits its column on one line (bold, as printed)', () => {
  const idCol = ['id', null, PDF_INDEX_W.id];
  const bad = am.ranked.filter((v) => linesOf(v.id, SMALL, colPx(idCol[2]), { bold: true }) !== 1).map((v) => v.id);
  assert.deepEqual(bad, [], `ids wider than the ID column: ${bad.join(', ')}`);
});

test('P2: no index cell breaks inside a word (every word fits its column on one line)', () => {
  const texts = { title: (v) => v.title, domain: (v) => v.domain, quality: (v) => v.quality || '', id: (v) => v.id };
  const bad = [];
  for (const [k, , w0] of DOC_INDEX_COLUMNS) {
    const w = PDF_INDEX_W[k] ?? w0;
    if (!texts[k]) continue;
    for (const v of am.ranked) for (const word of String(texts[k](v)).split(/\s+/).filter(Boolean)) {
      if (linesOf(word, SMALL, colPx(w), { bold: k === 'id' }) !== 1) bad.push(`${k}:${word}`);
    }
  }
  assert.deepEqual([...new Set(bad)], [], `words that would break mid-word: ${[...new Set(bad)].join(' | ')}`);
});

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const seen = [];
const m = buildDocModel({ ...ARGS, options: defaultDocOptions('English') });
const theme = resolveTheme('original', 'databricks', '', 'light');
await buildDocx(m, theme, { chartPng: async (svg) => { seen.push(svg); return new Uint8Array(PNG); }, views: am.ranked });
const svgsOf = (s) => [...String(s).matchAll(/<svg\b[^>]*\bdata-chart="[^"]+"[\s\S]*?<\/svg>/g)].map((x) => x[0]);
const marks = (svg) => (svg.match(/<(circle|path|polygon|polyline|ellipse)\b/g) || []).length + Math.max(0, (svg.match(/<rect\b/g) || []).length - 3);

test('P3: the Word purpose-page priority matrix has one dot per scored use case', () => {
  const mx = seen.find((s) => /data-chart="matrix"/.test(s));
  assert.ok(mx, 'a matrix chart was drawn for Word');
  const dots = (mx.match(/<circle\b/g) || []).length;
  const expected = (portfolioChartSvg('matrix', am.ranked, { w: 560, h: 290 }).match(/<circle\b/g) || []).length;
  assert.ok(expected > 0, 'the PDF matrix has dots');
  assert.equal(dots, expected, `Word matrix dots ${dots}, PDF matrix dots ${expected}`);
});

test('P4: no data chart in the PDF, Word or infographic is empty', () => {
  const pdf = agentPdfPages(ARGS).flatMap((p) => svgsOf(p.svg));
  const info = splitInfographic(infographicSvg(m, theme, am.ranked)).flatMap(svgsOf);
  const all = [['pdf', pdf], ['word', seen], ['info', info]];
  const empty = [];
  for (const [kind, list] of all) { assert.ok(list.length > 0, `${kind} has data charts`); for (const s of list) if (marks(s) === 0) empty.push(`${kind}:${(s.match(/data-chart="([^"]+)"/) || [])[1]}`); }
  assert.deepEqual(empty, [], `empty charts: ${empty.join(', ')}`);
});

// REQ-563: a KPI whose unit is the word "currency" prints the reporting currency code, never the placeholder word.
test('REQ-563: a KPI unit "currency" prints the reporting currency, or nothing when none is known', () => {
  const uc = (id, v) => ({ No: id, Name: id, Statement: 's', Solution: 's', 'Business Value': 'v', KPIs: [{ name: 'Total Revenue', direction: 'increase', unit: 'currency' }], ...v });
  const m = buildDocModel({ businessName: 'X', useCases: [uc('N01-U01'), uc('N02-U01')], values: { 'N01-U01': { amount: 1000, currency: 'AED', status: 'calculated' } }, options: {}, summary: [], foundations: [] });
  const kpis = m.useCases ? m.useCases.flatMap((u) => u.kpis) : JSON.stringify(m).match(/Total Revenue[^"]*/g);
  assert.ok(kpis.some((k) => /\(↑ AED\)/.test(k)), JSON.stringify(kpis));
  assert.ok(!kpis.some((k) => /currency/.test(k)), JSON.stringify(kpis));
});

// RC11K3-K12-03: the donut's centre label fits its hole, and a chart caption ends at a word, never "a…".
test('RC11K3-K12-03: donut label sits inside its hole; the value caption is whole or ends at a word', () => {
  const uc = { id: 'AI1-UC1', name: 'Cohort analysis', technique: 'Cohort Analysis', value: { amount: 228700, currency: 'USD', text: '$228.7K' } };
  for (const w of [200, 240, 320, 560]) {
    const svg = ucChartSvg('donut', uc, { w, h: 200 });
    const texts = [...svg.matchAll(/<text x="([\d.]+)" y="[\d.]+" font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map((t) => ({ x: Number(t[1]), size: Number(t[2]), s: t[3] }));
    const centre = texts.find((t) => /segments|^5$/.test(t.s)); const legend = texts.find((t) => /^Segment A/.test(t.s));
    const hole = (legend.x - 40 - centre.x) * 2 * 0.58 * 0.9; // legend text x = cx + r + 40, so r = legend.x - 40 - cx; the hole is 0.58 r each side of the centre
    assert.ok(centre.s.length * centre.size * 0.58 <= hole + 1, `w=${w}: "${centre.s}" is wider than the donut hole (${hole.toFixed(0)}px)`);
    const note = texts.find((t) => /Value at stake/.test(t.s));
    assert.ok(note && /228.7K/.test(note.s) && !/…|\sa$/.test(note.s), `w=${w}: caption "${note?.s}" is not cut mid-phrase`);
  }
});
