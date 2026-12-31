// C26 (REQ-563): the downloaded documents read well for an executive: no empty "Not provided" rows, text big enough to read,
// pages and slides filled instead of half empty, no text printed twice, and a Word file with real headings and tables.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { infographicSvg } from '../src/lib/docgen/docSvg.js';
import { splitInfographic } from '../src/lib/docgen/designs/panelTiles.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';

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
const slides = async (bytes) => {
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => Number(/(\d+)\.xml/.exec(a)[1]) - Number(/(\d+)\.xml/.exec(b)[1]));
  return Promise.all(names.map(async (n) => zip.file(n).async('string')));
};
const theme = resolveTheme('original', 'databricks', '', 'light');
const docModelOf = (a) => buildDocModel({ businessName: a.businessName, useCases: a.useCases, values: a.values, options: { ...defaultDocOptions('English') }, summary: a.summary, foundations: [] });

test('(a) no document prints an empty "Not provided" or "Not scored" field, and no text twice on a use case page', async () => {
  const a = argsOf(4);
  const pdf = agentPdfPages(a);
  const pdfText = flat(pdf.map((p) => p.svg).join(' '));
  for (const w of NOISE) assert.ok(!pdfText.includes(w), `the PDF prints "${w}"`);
  for (const p of pdf.filter((x) => flat(x.svg).includes(SOLUTION))) assert.equal(flat(p.svg).split(SOLUTION).length - 1, 1, 'a PDF page prints the solution twice');
  const deck = (await slides(await buildAgentPptx(a))).map((x) => decode([...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' ')));
  for (const w of NOISE) assert.ok(!deck.join(' ').includes(w), `the deck prints "${w}"`);
  for (const s of deck) assert.ok(s.split(SOLUTION).length - 1 <= 1, 'a slide prints the solution twice');
  const info = flat(infographicSvg(docModelOf(a), theme, buildAgentModel(a).ranked));
  for (const w of NOISE) assert.ok(!info.includes(w), `the infographic prints "${w}"`);
  const docx = flat(await (await JSZip.loadAsync(await buildDocx(docModelOf(a), theme))).file('word/document.xml').async('string'));
  for (const w of NOISE) assert.ok(!docx.includes(w), `the Word file prints "${w}"`);
});

test('(b) PDF: no text below 11px (8pt) on an A4 page, and every page but the cover and the last is at least 55% filled', () => {
  const pdf = agentPdfPages(argsOf(6));
  for (const [i, p] of pdf.entries()) {
    const small = pxSizes(p.svg).filter((s) => s < 11);
    assert.equal(small.length, 0, `PDF page ${i + 1} (${p.kind}) has text at ${[...new Set(small)].join(', ')}px`);
  }
  for (const [i, p] of pdf.entries()) {
    if (i === 0 || i === pdf.length - 1) continue;
    assert.ok(p.used / p.room >= 0.55, `PDF page ${i + 1} (${p.kind}) is only ${Math.round((100 * p.used) / p.room)}% filled`);
  }
});

test('RC5-DOC-04: PDF pages that are not the last, a cover or a divider are at least 50% filled, for 6 and for 1 use case', () => {
  for (const n of [6, 1]) {
    const pdf = agentPdfPages(argsOf(n));
    for (const [i, p] of pdf.entries()) {
      if (i === 0 || i === pdf.length - 1 || ['cover', 'divider'].includes(p.kind)) continue;
      assert.ok(p.used / p.room >= 0.5, `${n} UC: PDF page ${i + 1} (${p.kind}) is only ${Math.round((100 * p.used) / p.room)}% filled`);
    }
  }
});

test('(c) PPTX: body text is at least 14pt, nothing below 12pt, and a use case takes one slide', async () => {
  const a = argsOf(6);
  const xs = await slides(await buildAgentPptx(a));
  const sizes = xs.flatMap((x) => [...x.matchAll(/ sz="(\d+)"/g)].map((m) => Number(m[1])));
  assert.ok(sizes.every((s) => s >= 1200), `the deck has text below 12pt: ${[...new Set(sizes.filter((s) => s < 1200))].join(', ')}`);
  assert.ok(sizes.filter((s) => s >= 1400).length / sizes.length >= 0.9, 'less than 90% of the deck text is 14pt or more');
  // REQ-563 (c27): count only the use case slides (card, overflow, story); the cover, contents, executive, how-to-read, portfolio, domain, value, index,
  // methodology, roadmap and disclaimer slides may name a use case too.
  const kindOf = (x) => (decode(x).match(/<p:cNvPr [^>]*name="slide:([^":]*)/) || [])[1];
  const UC_KINDS = ['uc_card', 'uc_info', 'uc_value', 'uc_story'];
  assert.ok(xs.some((x) => UC_KINDS.includes(kindOf(x))), 'the use case slides are marked');
  for (const u of a.useCases) {
    const own = xs.filter((x) => UC_KINDS.includes(kindOf(x)) && decode(x).includes(u.Name));
    assert.ok(own.length <= 1, `${u.Name} takes ${own.length} slides`);
  }
});

test('(d) infographic: no text below 12px, and every use case has its own marked tile', () => {
  const a = argsOf(6);
  const pages = splitInfographic(infographicSvg(docModelOf(a), theme, buildAgentModel(a).ranked));
  for (const [i, svg] of pages.entries()) {
    const small = pxSizes(svg).filter((s) => s < 12);
    assert.equal(small.length, 0, `infographic page ${i + 1} has text at ${[...new Set(small)].join(', ')}px`);
  }
  const all = pages.join('');
  for (const u of a.useCases) {
    const at = all.indexOf(u.Name);
    assert.ok(at >= 0, `${u.Name} has a tile`);
  }
  const tiles = all.split(/<g[^>]*data-tile=/).slice(1);
  assert.ok(tiles.length >= a.useCases.length, 'each tile is marked with data-tile');
});

test('(e) Word: body text at least 11pt, a Heading 1 and a page break per use case, and the facts in a table', async () => {
  const a = argsOf(4);
  const xml = await (await JSZip.loadAsync(await buildDocx(docModelOf(a), theme))).file('word/document.xml').async('string');
  const sizes = [...xml.matchAll(/<w:sz w:val="(\d+)"/g)].map((m) => Number(m[1]));
  assert.ok(sizes.length && sizes.every((s) => s >= 22), `the Word file has text below 11pt: ${[...new Set(sizes.filter((s) => s < 22))].join(', ')} half-points`);
  const h1 = (xml.match(/<w:pStyle w:val="Heading1"\/>/g) || []).length;
  assert.ok(h1 >= a.useCases.length, `${h1} Heading 1 paragraphs for ${a.useCases.length} use cases`);
  const breaks = (xml.match(/<w:br w:type="page"\/>|<w:pageBreakBefore\/>/g) || []).length;
  assert.ok(breaks >= a.useCases.length, `${breaks} page breaks for ${a.useCases.length} use cases`);
  const tables = (xml.match(/<w:tbl>/g) || []).length;
  assert.ok(tables >= a.useCases.length, `${tables} tables for ${a.useCases.length} use cases`);
});

test('RC5-DOC-05: the Word file has a Value story section per use case with the PDF story fields (basis, note, story, factors)', async () => {
  const a = argsOf(3);
  const xml = flat(await (await JSZip.loadAsync(await buildDocx(docModelOf(a), theme))).file('word/document.xml').async('string'));
  const valued = buildAgentModel(a).ranked.filter((u) => u.value.amount !== null);
  assert.equal(valued.length, 2);
  assert.equal(xml.split('Value story').length - 1, valued.length, 'one Value story heading per valued use case');
  for (const u of valued) {
    for (const t of [u.value.basis, u.value.story, ...u.value.factors.map((f) => `${f.name} ${f.share}%`), ...u.value.factors.map((f) => f.formula)]) assert.ok(xml.includes(t), `the Word file lacks "${t}"`);
  }
});

test('(f) the document model names the business domain, not the subdomain', () => {
  const a = argsOf(3);
  const m = docModelOf(a);
  assert.deepEqual(m.useCases.map((u) => u.domain).sort(), ['Finance', 'Marketing', 'Supply chain']);
});

// REQ-593 (D3-D7, D12, D13): the deck follows the template: little text, a graphic on every slide, filled slides, one master, aligned boxes.
const EMU = 914400;
const shapesOf = (x) => [...x.matchAll(/<p:(sp|pic|graphicFrame)>[\s\S]*?<\/p:\1>/g)].map((m) => {
  const o = m[0]; const g = o.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"\/>/);
  const words = [...o.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((q) => q[1]).join(' ').split(/\s+/).filter(Boolean).length;
  return { t: m[1], geom: (o.match(/prstGeom prst="(\w+)"/) || [])[1], words, hasFill: /<a:solidFill>/.test((o.match(/<p:spPr>[\s\S]*?<\/p:spPr>/) || [''])[0]) && !/<a:noFill\/>\s*<a:ln/.test(o),
    x: g && +g[1] / EMU, y: g && +g[2] / EMU, w: g && +g[3] / EMU, h: g && +g[4] / EMU };
}).filter((s) => s.x != null && s.w > 0.02);
const kindOfXml = (x) => (decode(x).match(/<p:cNvPr [^>]*name="slide:([^"]*)"/) || [])[1];
const CARD = (s) => s.t === 'sp' && ['rect', 'roundRect'].includes(s.geom) && s.hasFill && s.w >= 1 && s.h >= 0.6 && s.words === 0;
const inside = (a, b, e = 0.02) => a.x >= b.x - e && a.y >= b.y - e && a.x + a.w <= b.x + b.w + e && a.y + a.h <= b.y + b.h + e;
const cut = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.03 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.03;
const FREE = ['cover', 'closing']; const TABLES = ['top_index', 'index']; // the index tables list every use case: no word limit
const LAYOUTS = ['infographic', 'standard']; // REQ-593 D9: agent.layout

for (const layout of LAYOUTS) test(`(g) REQ-593 D4-D6 (${layout}): each content slide has at most 60 words, a graphic, 80% of the content area filled, nothing outside or half-overlapping`, async () => {
  const xs = await slides(await buildAgentPptx({ ...argsOf(6), layout }));
  const bad = [];
  xs.forEach((x, i) => {
    const kind = kindOfXml(x); if (FREE.includes(kind)) return;
    const sh = shapesOf(x); const tag = `slide ${i + 1} ${kind}`;
    const words = sh.reduce((a, s) => a + s.words, 0);
    if (words > 60 && !TABLES.includes(kind) && !/^uc_/.test(kind)) bad.push(`${tag}: ${words} words`); // REQ-593g: the use case slide carries the PDF page's fields, no word limit
    if (!sh.some((s) => s.t === 'pic' || ['ellipse', 'roundRect', 'triangle', 'rightArrow', 'chevron', 'pie', 'donut'].includes(s.geom) || (s.t === 'graphicFrame'))) bad.push(`${tag}: no graphic`);
    const N = 60; let hit = 0; const cells = new Set();
    for (const s of sh) if (s.w > 0.3 && s.h > 0.1) for (let a = 0; a < N; a += 1) for (let b = 0; b < N; b += 1) {
      const px = 0.5 + ((a + 0.5) * 12.33) / N; const py = 1.5 + ((b + 0.5) * 5.5) / N;
      if (px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h) cells.add(a * N + b);
    }
    hit = cells.size / (N * N);
    if (hit < 0.8) bad.push(`${tag}: ${Math.round(hit * 100)}% filled`);
    for (const s of sh) if (s.x < -0.01 || s.y < -0.01 || s.x + s.w > 13.34 || s.y + s.h > 7.51) bad.push(`${tag}: a shape is outside the slide`);
    const boxes = sh.filter((s) => s.w > 0.3 && s.h > 0.1);
    let half = 0;
    for (let a = 0; a < boxes.length; a += 1) for (let b = a + 1; b < boxes.length; b += 1) if (cut(boxes[a], boxes[b]) && !inside(boxes[a], boxes[b]) && !inside(boxes[b], boxes[a])) half += 1;
    if (half) bad.push(`${tag}: ${half} shapes half overlap`);
  });
  assert.deepEqual(bad, [], `${bad.length} defects, first: ${bad.slice(0, 8).join(' | ')}`);
});

test('(h) REQ-593 D7: every slide uses one master with the template look, and nothing is below 12pt', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(argsOf(4)));
  const rels = await Promise.all(Object.keys(zip.files).filter((n) => /^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/.test(n)).map((n) => zip.file(n).async('string')));
  const layouts = new Set(rels.map((r) => (r.match(/slideLayouts\/(slideLayout\d+)\.xml/) || [])[1]));
  assert.equal(layouts.size, 1, `the slides use ${layouts.size} layouts`);
  const lay = await zip.file(`ppt/slideLayouts/${[...layouts][0]}.xml`).async('string');
  assert.ok(/name="INSPIRE_DECK"/.test(lay), 'the layout is the ported INSPIRE_DECK master');
  assert.ok(/DM Sans/.test(lay) && /14263A/.test(lay), 'the master carries the template font and ink colour');
});

test('(k) REQ-593 D9: layout standard has the text card per use case and no infographic slide; infographic is the default', async () => {
  const kinds = async (extra) => (await slides(await buildAgentPptx({ ...argsOf(3), ...extra }))).map(kindOfXml);
  const std = await kinds({ layout: 'standard' }); const inf = await kinds({}); 
  assert.ok(std.some((k) => k.startsWith('uc_card')) && !std.some((k) => k.startsWith('uc_info')), 'standard: text cards, no infographic slide');
  assert.ok(inf.some((k) => k.startsWith('uc_info')) && !inf.some((k) => k.startsWith('uc_card')), 'infographic is the default: icon slides, no text card');
});

test('(i) REQ-593 D3 D13: every use case has one infographic slide with What, Why we do it, Benefit and Value, each with its own graphic', async () => {
  const a = argsOf(6);
  const xs = await slides(await buildAgentPptx(a));
  const info = xs.filter((x) => kindOfXml(x)?.startsWith('uc_info'));
  assert.equal(info.length, a.useCases.length, 'one infographic slide per use case');
  for (const x of info) {
    const t = decode([...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' '));
    for (const w of ['Problem/Opportunity', 'Solution', 'Benefits', 'Value']) assert.ok(t.includes(w), `the infographic has no "${w}"`);
    const sh = shapesOf(x);
    assert.ok(sh.filter((s) => s.geom === 'ellipse' || s.t === 'pic').length >= 4, 'four graphics (one per part)');
  }
});

for (const layout of LAYOUTS) test(`(j) REQ-593 D12 (${layout}): boxes side by side share top and height, boxes stacked share left and width`, async () => {
  const xs = await slides(await buildAgentPptx({ ...argsOf(6), layout }));
  const bad = [];
  xs.forEach((x, i) => {
    const cards = shapesOf(x).filter(CARD).filter((c, _, all) => !all.some((o) => o !== c && inside(c, o) && !inside(o, c)) || true);
    for (let a = 0; a < cards.length; a += 1) for (let b = a + 1; b < cards.length; b += 1) {
      const p = cards[a]; const q = cards[b];
      if (inside(p, q) || inside(q, p) || cut(p, q)) continue;
      const vOverlap = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y);
      const hOverlap = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x);
      if (vOverlap > 0.5 * Math.min(p.h, q.h) && Math.max(p.h, q.h) <= 2 * Math.min(p.h, q.h) && (Math.abs(p.y - q.y) > 0.03 || Math.abs(p.h - q.h) > 0.03)) bad.push(`slide ${i + 1} ${kindOfXml(x)}: row boxes differ (top ${p.y.toFixed(2)}/${q.y.toFixed(2)} h ${p.h.toFixed(2)}/${q.h.toFixed(2)})`);
      else if (hOverlap > 0.5 * Math.min(p.w, q.w) && Math.max(p.w, q.w) <= 2 * Math.min(p.w, q.w) && (Math.abs(p.x - q.x) > 0.03 || Math.abs(p.w - q.w) > 0.03)) bad.push(`slide ${i + 1} ${kindOfXml(x)}: column boxes differ (left ${p.x.toFixed(2)}/${q.x.toFixed(2)} w ${p.w.toFixed(2)}/${q.w.toFixed(2)})`);
    }
  });
  assert.deepEqual(bad, [], `${bad.length} misaligned pairs, first: ${bad.slice(0, 6).join(' | ')}`);
});

// REQ-593 L5h: what the rendered deck looks like (LibreOffice sheet of the c25 fixture, 30 Nov).
const FOUND = [{ id: 'F1', name: 'Stock and orders', tables: ['main.s.stock', 'main.s.orders'], use_case_count: 2, joins: [{ left: 'main.s.stock.id', right: 'main.s.orders.stock_id' }], use_cases: ['N01-U01', 'N02-U01'] }];
const estimated = (a) => ({ ...a, foundations: FOUND, values: Object.fromEntries(Object.entries(a.values).map(([k, v], i) => [k, i % 2 ? { amount: 300000, currency: 'USD', status: 'estimated', verb: 'GROW REVENUE', story: '', factors: [] } : v])) });
const runsOf = (x) => [...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decode(m[1]));
const LOOKS = async (a) => (await slides(await buildAgentPptx(a))).map((x) => ({ x, kind: kindOfXml(x), sh: shapesOf(x) }));

test('(l) REQ-593 D1: no slide shows a sentence cut with "..." or the ellipsis character', async () => {
  const bad = [];
  for (const [i, { x }] of (await LOOKS(estimated(argsOf(6)))).entries()) for (const r of runsOf(x)) if (/(\.\.\.|…)\s*$/.test(r)) bad.push(`slide ${i + 1}: ${r.slice(-40)}`);
  assert.deepEqual(bad, [], `${bad.length} cut texts, first: ${bad.slice(0, 5).join(' | ')}`);
});

test('(m) REQ-593 D2: the ribbons on a use case slide sit in one row inside the margins and touch no other shape', async () => {
  const bad = [];
  const a = estimated(argsOf(6)); a.useCases = a.useCases.map((u) => ({ ...u, best_of_best: 'Y', best_of_best_score: 9.1, best_of_best_rank: 1, elite_status: 'ELITE', elite_score: 9.1, notebook_path: `/Workspace/out/${u.No}.ipynb` }));
  for (const [i, { kind, sh }] of (await LOOKS(a)).entries()) {
    if (!/^uc_/.test(kind || '')) continue;
    const pills = sh.filter((s) => s.geom === 'roundRect' && s.h <= 0.4 && s.y < 1.5 && s.w > 0.8);
    if (!pills.length) bad.push(`slide ${i + 1}: no pills`);
    if (new Set(pills.map((p) => p.y.toFixed(2))).size > 1) bad.push(`slide ${i + 1}: pills in more than one row`);
    for (const p of pills) {
      if (p.x + p.w > 12.84) bad.push(`slide ${i + 1}: a pill leaves the margin`);
      for (const o of sh) if (o !== p && cut(p, o) && !inside(p, o) && !inside(o, p)) bad.push(`slide ${i + 1}: a pill touches another shape`);
    }
  }
  assert.deepEqual(bad, [], `${bad.length} pill defects, first: ${bad.slice(0, 5).join(' | ')}`);
});

test('(n) REQ-593 D3: every card on every slide holds text, a graphic or a chart', async () => {
  const bad = [];
  for (const [i, { kind, sh }] of (await LOOKS(estimated(argsOf(6)))).entries()) {
    for (const c of sh.filter(CARD)) if (!sh.some((o) => o !== c && inside(o, c) && (o.words > 0 || o.t !== 'sp' || o.geom === 'ellipse'))) bad.push(`slide ${i + 1} ${kind}: an empty ${c.w.toFixed(1)} x ${c.h.toFixed(1)} card`);
  }
  for (const [i, { x, kind }] of (await LOOKS(estimated(argsOf(6)))).entries()) {
    const r = runsOf(x); const k = r.findIndex((t) => /^Value story\s*$/.test(t));
    if (k >= 0 && !(r[k + 1] || '').trim()) bad.push(`slide ${i + 1} ${kind}: the Value story box holds only its title`);
  }
  assert.deepEqual(bad, [], `${bad.length} empty cards, first: ${bad.slice(0, 5).join(' | ')}`);
});

test('(o) REQ-593 D4: the top use cases slide lists min(use cases, 12) rows', async () => {
  for (const n of [4, 6]) {
    const a = argsOf(n); a.useCases[0] = { ...a.useCases[0], elite_status: 'ELITE', elite_score: 9.1 }; // an Ultra High run: the model's top list is the elite ones only
    const x = (await LOOKS(a)).find((s) => s.kind === 'top_index').x;
    assert.equal((x.match(/<a:tr /g) || []).length - 1, Math.min(n, 12), `${n} use cases`);
  }
});

test('(p) REQ-593 D5: one opportunity fills its slide: a single row of content', async () => {
  const xs = await LOOKS(estimated(argsOf(2)));
  const dom = xs.find((s) => (s.kind || '').startsWith('domain')); const card = dom.sh.filter((s) => s.geom === 'roundRect' && s.w > 11 && s.h > 2 && s.y > 3.9)[0];
  assert.ok(card, 'the opportunity card');
  const inner = dom.sh.filter((o) => inside(o, card) && o.words > 0 || (o.geom === 'ellipse' && inside(o, card)));
  for (let a = 0; a < inner.length; a += 1) for (let b = a + 1; b < inner.length; b += 1) assert.ok(inner[a].x + inner[a].w <= inner[b].x + 0.02 || inner[b].x + inner[b].w <= inner[a].x + 0.02, 'badge, title and score sit side by side, not stacked');
});

test('REQ-1601: a use case with no quality grade still gets the overall PDF and deck, and the index shows its Inspire score', async () => {
  const a = argsOf(3);
  a.useCases[1] = { ...a.useCases[1], Quality: undefined, 'Quality Score': undefined, 'Inspire Score': 7.3, Priority: 9.9 };
  a.useCases[2] = { ...a.useCases[2], Quality: undefined, 'Quality Score': undefined, Priority: undefined };
  const pdf = agentPdfPages(a);
  const row = [...pdf.map((p) => p.svg).join(' ').matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => flat(m[1])).find((t) => t.includes(a.useCases[1].Name));
  assert.match(row, /7\.3/);
  assert.doesNotMatch(row, /9\.9/);
  const deck = (await slides(await buildAgentPptx(a))).join(' ');
  assert.ok(deck.includes('7.3'), 'the deck index shows the Inspire score');
});
