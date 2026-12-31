// C25 (REQ-559 part 1): the PDF is the agent's original catalog PDF (the 6a7361a39 notebook, _catalog_pdf_html) plus value.
// Same sections and order, the same use case card with every label it had, the use case's value on each card, and one value page
// after the last domain's cards and before the index. The strategy document is made by the same generator.
import { displayId } from '../../shared/useCaseId.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { agentPdfPages, buildAgentPdf, pageTextLines } from '../src/lib/docgen/agentPdf.js';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { strategyPagesSvg } from '../src/lib/strategyDoc.js';
import { moneyText } from '../src/lib/valueWizard.js';

// Every label the old use case card printed. Source: 6a7361a39 app/agent/agent/dbx_inspire_ai_agent.ipynb, concatenated cells
// (c25_scratch/old_src.py): _pdf_use_case_card 55957-55993, _use_case_view 55094-55179, the view constants 54507-54546
// (_USE_CASE_VIEW_TEXT, _USE_CASE_VIEW_FACTS, _USE_CASE_VIEW_VALUE, _USE_CASE_VIEW_SCORES) and their English in
// ENGLISH_TRANSLATIONS 19551-19889.
const OLD_UC_CARD_LABELS = [
  // _USE_CASE_VIEW_TEXT (narrative blocks)
  'Problem/Opportunity', 'Solution', 'Benefits',
  // _USE_CASE_VIEW_FACTS, plus data_filters, kind and key_measure_note inserted by _use_case_view
  'Sponsor', 'Beneficiary', 'Business Priority Alignment', 'Strategic Goals Alignment', 'Analytics Technique', 'Type',
  'Use Case Kind', 'Key measure', // REQ-561: Tables Involved, Data Foundations and Data Filters are technical and no longer on the card
  // REQ-593g: the one page no longer prints the value facts (What you get, KPIs, Expected Key Results, Value estimate, Measures of Success, Financial/Non-Financial Benefits); the value box carries Basis and Value story
  // metrics: quality, then _USE_CASE_VIEW_SCORES
  'go/inspire Score', 'Value', 'Feasibility', // C178 (Amr, 28 Dec 2026: "only keep inspire score, feasibility and $value"): the Quality, Elite, Quality Score, Best-of-Best and Priority tiles are gone
];
// The ribbons and the notebook button of _pdf_use_case_card.
const OLD_RIBBONS = { meets: 'Meets your quality bar', star: 'Best of Best', coverageReason: 'Reason', notebook: 'Open the Genie notebook' };

const full = (id, domain, sub, name, extra = {}) => ({
  No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: sub, type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: `Teams cannot see ${name.toLowerCase()} early enough. A second sentence explains more.`,
  Solution: `A model scores ${name.toLowerCase()} every day from the order history.`,
  'Business Value': `Planners act a week sooner on ${name.toLowerCase()}.`,
  Beneficiary: 'Planning lead', Sponsor: 'Chief Operating Officer', 'Business Priority Alignment': 'Increase Revenue',
  'Strategic Goals Alignment': 'Reduce Cost, Increase Revenue', 'Tables Involved': 'main.s.orders, main.s.customers',
  Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': 8.7, elite_score: 8.1, bob_score: 8.4, Priority: 8.9, Value: 4.5, Feasibility: 4.2,
  data_filters: [{ column: 'region', text: 'north' }], use_case_kind: 'forecast', kind_label: 'Forecast', kind_family_label: 'Predict',
  key_measure_note: 'Units sold per day', serving_summary: 'A daily forecast per product', method_summary: 'Exponential smoothing per series',
  value_source: 'Less waste', value_estimate_text: 'About 2% less waste',
  KPIs: [{ name: 'Waste rate', direction: 'decrease', unit: '%' }], 'Expected Key Results': [{ statement: 'Waste down 2 points in a quarter' }],
  'Measures of Success': ['Forecast error under 15%'], 'Financial Benefits': ['Lower write-offs'], 'Non-Financial Benefits': ['Calmer mornings'],
  Foundations: ['F1'], notebook_path: `/Workspace/out/${id}.ipynb`, ...extra,
});
const UCS = [
  full('N01-U01', 'Sales', 'Demand', 'Forecast product demand', { elite_status: 'ELITE', best_of_best: 'Y', best_of_best_rank: 1, best_of_best_score: 9.1 }),
  full('N01-U02', 'Sales', 'Pricing', 'Price elasticity by store', { 'Inspire Score': 7.9 }),
  full('N02-U01', 'Operations', 'Stock', 'Spot late suppliers', { 'Inspire Score': 8.2 }),
  full('N02-U02', 'Operations', 'Stock', 'Cover a quiet domain', { 'Inspire Score': 5.1, elite_status: 'DOMAIN_COVERAGE_PICK', coverage_pick_reason: 'no use case above the bar' }),
];
const VALUES = {
  'N01-U01': { amount: 1200000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [{ name: 'Waste', share: 0.7 }, { name: 'Labour', share: 0.3 }] },
  'N01-U02': { amount: 300000, currency: 'USD', status: 'estimated', verb: 'GROW REVENUE', story: '', factors: [] },
  'N02-U01': { amount: 450000, currency: 'USD', status: 'estimated', verb: 'AVOID RISK', story: '', factors: [] },
};
const FOUNDATIONS = [{ id: 'F1', name: 'Orders and customers', tables: ['main.s.orders', 'main.s.customers'], use_case_count: 3,
  joins: [{ left: 'main.s.orders.customer_id', right: 'main.s.customers.id' }], use_cases: ['N01-U01', 'N01-U02', 'N02-U01'] }];
const SUMMARY = ['Acme runs stores where margins move daily.', 'Forecasting and pricing are the first moves.'];
const ARGS = { businessName: 'Acme', useCases: UCS, values: VALUES, summary: SUMMARY, foundations: FOUNDATIONS, language: 'English', date: '2026-11-26' };

const pages = agentPdfPages(ARGS);
const collapse = (kinds) => kinds.filter((k, i) => k !== kinds[i - 1]);
const articleOf = (id) => pages.filter((p) => p.kind === 'cards').map((p) => p.svg)
  .flatMap((s) => [...s.matchAll(/<article class="uc[^"]*" data-uc="([^"]+)"[\s\S]*?<\/article>/g)].filter((m) => m[1] === id).map((m) => m[0])).join('\n');

test('(a) the page sequence is the agent PDF order, with the value page after the last domain and before the index', () => {
  const seq = collapse(pages.map((p) => (p.kind === 'domain' || p.kind === 'cards' ? `${p.kind}${p.domain}` : p.kind)));
  assert.deepEqual(seq, ['cover', 'contents', 'exec', 'purpose', 'guide', 'portfolio', 'domain1', 'cards1', 'domain2', 'cards2', 'value', 'index',
    'methodology', 'roadmap', 'disclaimer', 'infographic', 'closing']); // RC2-W4-04 spec sync: the At a glance page comes before the closing page (was appended last)
  // Domain 1 (Sales, best rank) holds its use cases; domain 2 holds the other two.
  const ids = (d) => pages.filter((p) => p.kind === 'cards' && p.domain === d).map((p) => p.svg).join('').match(/data-uc="[^"]+"/g);
  assert.deepEqual([...new Set(ids(1))], ['data-uc="AI01-UC01"', 'data-uc="AI01-UC02"']);
  assert.deepEqual([...new Set(ids(2))], ['data-uc="AI02-UC01"', 'data-uc="AI02-UC02"']);
  assert.ok(pages.every((p) => /^<svg [^>]*width="794" height="1123"/.test(p.svg) && p.svg.includes('<foreignObject')), 'every page is an A4 foreignObject SVG');
  assert.ok(pages.every((p) => p.used <= p.room), 'no page is filled past its height (the height model)');
  const exec = pages.find((p) => p.kind === 'exec').svg;
  assert.ok(exec.includes('Executive Summary') && exec.includes(SUMMARY[0]), 'the executive summary page carries the summary');
  // REQ-668: a domain is a separator page (number and name) then a summary page; the opener text is on the summary, so check both.
  const dom = pages.filter((p) => p.kind === 'domain' && p.domain === 2).map((p) => p.svg).join('');
  assert.ok(dom.includes('Operations') && dom.includes('About this domain') && dom.includes('Top opportunities'), 'the domain opener');
});

test('(b) every use case card carries every label of the old card, the ribbons and the notebook button', () => {
  for (const uc of UCS) {
    const html = articleOf(displayId(uc.No));
    assert.ok(html, `${uc.No} has a card`);
    for (const label of OLD_UC_CARD_LABELS) assert.ok(html.includes(`>${label}<`), `${uc.No} card shows the label ${label}`);
    assert.ok(html.includes(OLD_RIBBONS.notebook), `${uc.No} has the notebook button`);
    assert.ok(html.includes(uc.Statement.split('.')[0]) && html.includes(uc['Business Value']), `${uc.No} prints its text in full`);
  }
  assert.ok(articleOf('AI01-UC01').includes(OLD_RIBBONS.meets), 'meets the bar ribbon');
  assert.ok(articleOf('AI01-UC01').includes(`${OLD_RIBBONS.star} #1`), 'Best of Best ribbon');
  assert.ok(articleOf('AI02-UC02').includes(`${OLD_RIBBONS.coverageReason}:`) && articleOf('AI02-UC02').includes('no use case above the bar'), 'coverage ribbon');
  assert.ok(!articleOf('AI02-UC02').includes(OLD_RIBBONS.meets), 'a coverage pick does not meet the bar');
});

test('(c) each card shows its value a year with its basis, and the value page totals add up', () => {
  for (const uc of UCS) {
    const html = articleOf(displayId(uc.No));
    const v = VALUES[uc.No];
    assert.ok(html.includes('Value at stake per year'), `${uc.No} has the value block`);
    if (v) {
      assert.ok(html.includes(moneyText(v.currency, v.amount)), `${uc.No} shows ${moneyText(v.currency, v.amount)}`);
      assert.ok(html.includes('Basis'), `${uc.No} shows its basis`);
      assert.equal(html.includes('Estimate note'), v.status === 'estimated', `${uc.No} shows the estimate note only when it is an estimate`);
    } else assert.ok(html.includes('Value not calculated yet'), `${uc.No} says it has no value`);
  }
  const value = pages.filter((p) => p.kind === 'value');
  assert.equal(value.length, 1, 'one value page');
  const s = value[0].svg;
  const total = Object.values(VALUES).reduce((a, v) => a + v.amount, 0);
  assert.equal(Number(/data-total-amount="(\d+(?:\.\d+)?)"/.exec(s)?.[1]), total, 'the page total is the sum of the use case values');
  assert.ok(s.includes(moneyText('USD', total)), 'the total is printed');
  const domains = [...s.matchAll(/data-domain-amount="(\d+(?:\.\d+)?)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(domains, [1500000, 450000], 'value per domain, in domain order');
  assert.equal(domains.reduce((a, b) => a + b, 0), total, 'the domains add up to the total');
  assert.ok(s.indexOf('Forecast product demand') < s.indexOf('Spot late suppliers') && s.indexOf('Spot late suppliers') < s.indexOf('Price elasticity by store'), 'top use cases by value, highest first');
  assert.ok(s.includes('Cover a quiet domain') && s.includes('Value not calculated yet'), 'a use case with no value says so');
  const m = buildAgentModel(ARGS);
  assert.equal(m.value.total.amount, total);
  assert.equal(m.value.nWith, 3);
  assert.equal(m.value.nWithout, 1);
});

test('(d) right-to-left languages keep the agent direction, and the pages build in Node without a DOM', () => {
  const ar = agentPdfPages({ ...ARGS, language: 'Arabic' });
  assert.ok(ar.length > 10);
  assert.ok(ar.every((p) => /dir="rtl"/.test(p.svg)), 'every Arabic page is right to left');
  assert.equal(typeof globalThis.document, 'undefined');
});

test('(e) Strategy Docs (the pdf kind) and the strategy document use the agent PDF generator', () => {
  const strategy = fs.readFileSync(new URL('../src/lib/strategyDoc.js', import.meta.url), 'utf8');
  const gen = fs.readFileSync(new URL('../src/lib/generateDocs.js', import.meta.url), 'utf8');
  assert.match(strategy, /from '\.\/docgen\/agentPdf\.js'/);
  assert.doesNotMatch(strategy, /briefPagesSvg/);
  assert.match(gen, /from '\.\/docgen\/agentPdf\.js'/);
  assert.doesNotMatch(/if \(file\.kind === 'pdf'\) \{[\s\S]*?\n {2}\}/.exec(gen)?.[0] || '', /briefPagesSvg/, 'the pdf kind no longer draws the brief pages');
  const svgs = strategyPagesSvg({ businessName: 'Acme', useCases: UCS, values: VALUES, summary: SUMMARY, foundations: FOUNDATIONS });
  const all = svgs.join('\n');
  assert.ok(svgs.every((s) => typeof s === 'string' && s.includes('<foreignObject')), 'strategy pages are agent PDF pages');
  assert.ok(all.includes('class="uc') && all.includes('Value at stake per year'), 'strategy pages carry the agent use case card with value');
  for (const uc of UCS) assert.ok(all.includes(displayId(uc.No)) && all.includes(uc.Name), `${uc.No} is in the strategy document`);
});

test('(DOC-01) the raster PDF carries an invisible text layer: headings and body text are text, in reading order', async () => {
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64').toString('base64');
  const rasterize = async (svg, scale) => ({ dataUrl: `data:image/jpeg;base64,${jpeg}`, type: 'image/jpeg', width: Math.round(794 * scale), height: Math.round(1123 * scale) });
  const bytes = await buildAgentPdf(ARGS, rasterize, { layout: null });
  const s = Buffer.from(bytes).toString('latin1');
  assert.ok(/ 3 Tr /.test(s) && /\/BaseFont \/Helvetica/.test(s), 'invisible text render mode and a font');
  const at = (t) => s.indexOf(t);
  assert.ok(at('(Executive Summary) Tj') > 0, 'the page heading is text');
  assert.ok(at(`(${SUMMARY[0]}`) > at('(Executive Summary) Tj'), 'the body sentence is text, after its heading');
});

test('(DOC-03, T-DOC-03) every design x Light/Dark x page: the page stylesheet parses whole and body text is 4.5:1 on the page ground', async () => {
  const { resolveTheme, contrastRatio } = await import('../src/lib/docgen/docStyles.js');
  const { DESIGNS } = await import('../src/lib/docgen/designs/model.js');
  for (const id of Object.keys(DESIGNS)) for (const mode of ['light', 'dark']) {
    const theme = { ...resolveTheme('executive', 'databricks', '', mode), design: id, tokens: DESIGNS[id].themes[mode], fonts: DESIGNS[id].fonts };
    for (const p of agentPdfPages({ ...ARGS, theme })) {
      const css = p.svg.match(/<style>([\s\S]*?)<\/style>/)[1];
      let depth = 0; const stray = [];
      for (const l of css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) { if (l.trim() && depth === 0 && !l.includes('{')) stray.push(l); depth += (l.match(/{/g) || []).length - (l.match(/}/g) || []).length; }
      assert.deepEqual(stray, [], `${stray[0]} ${id} ${mode} ${p.kind}: a stray line in the stylesheet swallows the next rule (the page ground)`);
      const rule = (sel) => css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.]/g, '\\.')} \\{[^}]*\\}`, 'g')) || [];
      const bgs = rule('.ap').map((r) => r.match(/background: (#\w+)/)?.[1]).filter(Boolean);
      const bg = p.svg.includes('class="ap bleed') ? null : bgs[0];
      assert.ok(bgs.length, `${id} ${mode} ${p.kind}: the .ap page ground is set`);
      if (bg) {
        const ink = rule('.ap')[0].match(/color: (#\w+)/)[1];
        assert.ok(contrastRatio(ink, bg) >= 4.5, `${id} ${mode} ${p.kind}: body ${ink} on ${bg}`);
      }
    }
  }
});

test('REQ-594 L7: the value page has "Discovery effort saved" with hours, amount and the rate line', () => {
  const s = agentPdfPages(ARGS).find((p) => p.kind === 'value').svg;
  const c = buildAgentModel(ARGS).value.consultant;
  assert.equal(c.hours, 4 * 6 + 4 * 80 + 16);
  assert.ok(s.includes('Discovery effort saved'));
  assert.ok(s.includes(`${c.hours} hours`) && s.includes(moneyText('USD', c.amount)));
  assert.ok(s.includes('Typical rates; change them in Settings'));
});

// GI-3a (REQ-623, REQ-624): the PDF says go/inspire, and the run, each use case heading and each index ID link into the App.
test('GI-3a: link annotations to each use case and the run, and go/inspire on page 1 with no Databricks Inspire AI', async () => {
  const args = { ...ARGS, useCases: UCS.slice(0, 3), appUrl: 'https://x.app', sessionId: '42' };
  const pages = agentPdfPages(args);
  assert.ok(pageTextLines(pages[0].svg).join(' ').includes('go/inspire'), 'page 1 says go/inspire');
  assert.ok(pages.every((p) => !pageTextLines(p.svg).join(' ').includes('Databricks Inspire AI')), 'no page says Databricks Inspire AI');
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64').toString('base64');
  const rasterize = async (svg, scale) => ({ dataUrl: `data:image/jpeg;base64,${jpeg}`, type: 'image/jpeg', width: Math.round(794 * scale), height: Math.round(1123 * scale) });
  // A layout stand-in: one 100 x 12 box per anchor, so the test reads the links the pages ask for; the browser gives the real boxes.
  const layout = async (svg) => ({ w: 794, h: 1123, ops: [], links: [...svg.matchAll(/<a href="([^"]+)"/g)].map((a, i) => ({ x: 60, y: 100 + 14 * i, w: 100, h: 12, url: a[1].replace(/&amp;/g, '&') })) });
  const s = Buffer.from(await buildAgentPdf(args, rasterize, { layout })).toString('latin1');
  const uris = [...s.matchAll(/\/URI \(([^)]*)\)/g)].map((x) => x[1]);
  assert.ok(uris.filter((u) => u.startsWith('https://x.app/#/review/42/')).length >= 3, `>= 3 use case links, got ${uris.length}`);
  for (const uc of UCS.slice(0, 3)) assert.ok(uris.includes(`https://x.app/#/review/42/${encodeURIComponent(displayId(uc.No))}`), `${uc.No} has its link`);
  assert.ok(uris.includes('https://x.app/#/review/42'), 'the run link');
});
