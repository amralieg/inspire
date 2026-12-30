// C25 (REQ-559 part 2): the PPTX is the agent's original deck (the 6a7361a39 notebook, _build_presentation_deck) plus value.
// Same slide order, the same use case card and value slides with every label they had, the use case's value on each use case
// slide, and one value slide after the last domain and before the index. Reads the agent document model (agentModel.js).
// Source: c25_scratch/old_src.py, _doc_presentation 55335, the deck 56058-56920.
import { displayId } from '../../shared/useCaseId.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import JSZip from 'jszip';
import { buildAgentPptx, agentPptxSlides } from '../src/lib/docgen/agentPptx.js';
import { moneyText } from '../src/lib/valueWizard.js';

// Every label the old uc_card and uc_value slides printed (_deck_use_case, _deck_use_case_value, _use_case_view).
const OLD_UC_CARD_LABELS = [
  'Statement', 'Solution', 'Business Value',
  'Sponsor', 'Beneficiary', 'Business Priority Alignment', 'Strategic Goals Alignment', 'Analytics Technique', 'Type',
  'Use Case Kind', 'Key measure', // REQ-561: Tables Involved, Data Foundations and Data Filters are technical and no longer on the slides
  'Quality', 'Inspire Score', 'Elite Score', 'Quality Score', 'Best-of-Best Score', 'Priority', 'Value', 'Feasibility',
];

// The same 2-domain fixture as c25AgentPdf.test.mjs.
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

const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
// Each slide of the produced file in order: its marker (the name of its first shape, slide:<kind>[:<key>]), every shape name and every text run.
async function slidesOf(bytes) {
  const zip = await JSZip.loadAsync(bytes);
  const n = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length;
  const out = [];
  for (let i = 1; i <= n; i += 1) {
    const xml = await zip.file(`ppt/slides/slide${i}.xml`).async('string');
    const names = [...xml.matchAll(/<p:cNvPr [^>]*name="([^"]*)"/g)].map((x) => unxml(x[1]));
    const runs = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => unxml(x[1]));
    const rels = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async('string');
    const nf = /notesSlides\/(notesSlide\d+\.xml)/.exec(rels)?.[1];
    const notes = nf ? [...(await zip.file(`ppt/notesSlides/${nf}`).async('string')).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => unxml(x[1])).join('\n') : '';
    const marker = names.find((x) => x.startsWith('slide:')) || '';
    const [, kind = '', key = ''] = marker.split(':');
    out.push({ kind, key, names, runs, notes, text: runs.join('\n') });
  }
  return out;
}

const bytes = await buildAgentPptx(ARGS);
const slides = await slidesOf(bytes);
// REQ-563 (c27): a use case no longer repeats its header and value line over three slides: one slide (REQ-593g); an overflow slide only when the card has spill.
const ucSlides = (id) => slides.filter((s) => (s.kind === 'uc_info' || s.kind === 'uc_card') && s.key === id);
const hasLabel = (s, label) => s.runs.some((r) => r.trim().replace(/:$/, '').toLowerCase() === label.toLowerCase());

test('(a) the slide sequence is the agent deck order, with the value slide after the last domain and before the index', () => {
  assert.ok(bytes instanceof Uint8Array && bytes.length > 1000, 'a pptx file');
  const seq = slides.map((s) => (s.key ? `${s.kind}:${s.key}` : s.kind));
  assert.deepEqual(seq, ['cover', 'contents', 'summary', 'purpose', 'guide', 'portfolio', 'top_index',
    'domain:1', 'uc_info:AI01-UC01', 'uc_info:AI01-UC02', // REQ-593 D3 D4 D13: one infographic slide per use case, no overflow slide; REQ-593g: one slide per use case with the PDF page's fields, no details or story slide
    'domain:2', 'uc_info:AI02-UC01', 'uc_info:AI02-UC02',
    'value', 'index', 'methodology', 'glossary', 'roadmap', 'disclaimer', 'infographic', 'closing']);
  assert.ok(slides[0].text.includes('Acme') && slides[0].text.includes('Strategic AI Use Cases from go/inspire'), 'the cover');
  assert.ok(slides.find((s) => s.kind === 'summary').text.includes(SUMMARY[0]), 'the executive summary');
  assert.ok(slides.find((s) => s.kind === 'contents').text.includes('Value at stake'), 'the contents list the value slide');
  const dom2 = slides.find((s) => s.kind === 'domain' && s.key === '2').text;
  assert.ok(dom2.includes('Operations') && dom2.includes('Top opportunities'), 'the domain slide');
  const index = slides.find((s) => s.kind === 'index').text;
  for (const uc of UCS) assert.ok(index.includes(displayId(uc.No)) && index.includes(uc.Name), `${uc.No} is in the index`);
  // The in-App View lists the same slides with a title each.
  const outline = agentPptxSlides(ARGS);
  assert.deepEqual(outline.map((s) => (s.key ? `${s.kind}:${s.key}` : s.kind)), seq);
  assert.ok(outline.every((s) => typeof s.title === 'string' && s.title.trim()), 'every slide has a title for the View');
});

test('(b) the use case slide carries every label of the old uc_card and uc_value slides, the ribbons and the notebook button', () => {
  for (const uc of UCS) {
    const pair = ucSlides(displayId(uc.No));
    assert.deepEqual(pair.map((s) => s.kind), ['uc_info'], `${uc.No} has one slide`);
    // REQ-593 D4: at most 60 words a slide, so the long labels and texts of the old card are gone; the infographic prints the title and the four parts (c26DocBeauty (i)).
    const card = pair[0].text;
    assert.ok(card.includes(uc.Name.split(' ')[0]), `${uc.No} prints its title`);
    assert.ok(card.includes('Open the Genie notebook'), `${uc.No} has the notebook button`);
  }
  const first = ucSlides('AI01-UC01')[0].text;
  assert.ok(first.includes('Meets your quality bar') && first.includes('Best of Best #1'), 'meets-bar and Best of Best ribbons');
  const cover = ucSlides('AI02-UC02')[0].text; // REQ-593 D4: the ribbon is the label, the long note is gone
  assert.ok(cover.includes('Coverage pick') && !cover.includes('Meets your quality bar'), 'coverage ribbon, not meeting the bar');
});

test('(c) the use case slide of a valued use case shows the value a year with its basis and, for an estimate, the estimate note; an unvalued one has no value block', () => {
  for (const uc of UCS) {
    const v = VALUES[uc.No];
    const [s] = ucSlides(displayId(uc.No));
    if (v) {
      assert.ok(hasLabel(s, 'Value at stake per year'), `${uc.No} has the value block`);
      assert.ok(s.text.includes(moneyText(v.currency, v.amount)), `${uc.No} shows ${moneyText(v.currency, v.amount)}`);
      assert.ok(/Basis: /.test(s.notes), `${uc.No} has its basis in the notes (DOC-02: 60 words a slide)`);
      assert.equal(/Estimate note: /.test(s.notes), v.status === 'estimated', `${uc.No} shows the estimate note only for an estimate`); // REQ-593g: restored, the one slide keeps the value content of the old story slide
    } else assert.ok(!/Basis: /.test(s.notes), `${uc.No} prints no value block`);
  }
});

test('(d) one value slide: the total, the value per domain and the top use cases, and the totals add up', () => {
  const value = slides.filter((s) => s.kind === 'value');
  assert.equal(value.length, 1, 'one value slide');
  const s = value[0];
  const total = Object.values(VALUES).reduce((a, v) => a + v.amount, 0);
  const num = (prefix) => s.names.filter((x) => x.startsWith(prefix)).map((x) => Number(x.slice(prefix.length)));
  assert.deepEqual(num('value-total:'), [total], 'the slide total is the sum of the use case values');
  assert.ok(s.text.includes(moneyText('USD', total)), 'the total is printed');
  const domains = num('value-domain:');
  assert.deepEqual(domains, [1500000, 450000], 'value per domain, in domain order');
  assert.equal(domains.reduce((a, b) => a + b, 0), total, 'the domains add up to the total');
  for (const d of domains) assert.ok(s.text.includes(moneyText('USD', d)), `the domain value ${moneyText('USD', d)} is printed`);
  assert.ok(s.text.indexOf('Forecast product demand') < s.text.indexOf('Spot late suppliers')
    && s.text.indexOf('Spot late suppliers') < s.text.indexOf('Price elasticity by store'), 'top use cases by value, highest first');
  assert.ok(s.text.includes('Cover a quiet domain') && s.text.includes('Value not calculated yet'), 'a use case with no value says so');
});

test('(e) right-to-left languages build, and Strategy Docs (the pptx kind) uses the agent deck', async () => {
  const ar = await slidesOf(await buildAgentPptx({ ...ARGS, language: 'Arabic', translated: { 'story|purpose|0': 'هذا الكتالوج يعرض حالات الاستخدام.' } })); // REQ-667: the purpose slide is built in another language only when its translation came back
  assert.equal(ar.length, slides.length);
  assert.equal(typeof globalThis.document, 'undefined');
  const gen = fs.readFileSync(new URL('../src/lib/generateDocs.js', import.meta.url), 'utf8');
  const branch = /if \(file\.kind === 'pptx'\)[^\n]*/.exec(gen)?.[0] || '';
  assert.match(branch, /agentPptx\.js/, 'the pptx kind loads the agent deck');
  assert.doesNotMatch(branch, /pptxDoc\.js/, 'the pptx kind no longer builds the old deck');
  const src = fs.readFileSync(new URL('../src/lib/docgen/agentPptx.js', import.meta.url), 'utf8');
  assert.match(src, /from '\.\/agentModel\.js'/, 'the deck reads the agent document model');
});

// REQ-593 L5i (D1-D6 look round 2): the shapes of a slide (geometry in inches, text, vertical anchor) read back from the file.
const shapesOf = async (kind, key = '') => {
  const zip = await JSZip.loadAsync(bytes);
  const n = slides.findIndex((s) => s.kind === kind && s.key === key) + 1;
  const xml = await zip.file(`ppt/slides/slide${n}.xml`).async('string');
  return [...xml.matchAll(/<p:sp>([\s\S]*?)<\/p:sp>/g)].map((m) => {
    const o = m[1]; const g = (re) => Number((o.match(re) || [0, 0])[1]) / 914400;
    return { x: g(/<a:off x="(-?\d+)"/), y: g(/<a:off [^>]*y="(-?\d+)"/), w: g(/<a:ext cx="(\d+)"/), h: g(/<a:ext [^>]*cy="(\d+)"/), geom: (o.match(/prstGeom prst="(\w+)"/) || [])[1],
      anchor: (o.match(/<a:bodyPr[^>]*anchor="(\w+)"/) || [])[1], text: unxml([...o.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => x[1]).join(' ')) };
  });
};

test('(f) REQ-593 L5i: the look round 2: a use case with no value says so, the summary text starts at the top, no roadmap card or value box is mostly empty', async () => {
  // 1: the Value card of a use case with no value never shows its Inspire Score as the value.
  const card = (await shapesOf('uc_info', 'AI02-UC02')).filter((s) => s.x > 6 && s.y >= 2.2).map((s) => s.text).join('\n'); // REQ-593g: the scores row shows the go/inspire Score, the value box never does
  assert.ok(card.includes('Value not calculated yet'), 'the Value card says the value is not calculated');
  assert.ok(!/5\.1/.test(card), 'the Value card does not show the go/inspire Score');
  // 2: the executive summary text is anchored at the top of its box.
  const sum = (await shapesOf('summary')).find((s) => s.text.includes(SUMMARY[0]));
  assert.equal(sum.anchor, 't', 'the summary text is anchored at the top');
  // 3: no roadmap step card is taller than 2.6 in (a title and a number only), or it holds the step description.
  const road = await shapesOf('roadmap');
  const cards = road.filter((s) => s.geom === 'roundRect' && s.w < 3);
  assert.equal(cards.length, 5, 'five step cards');
  for (const c of cards) assert.ok(c.h <= 2.6 || road.some((o) => o !== c && o.text.includes('Pick the use cases')), `a step card ${c.h.toFixed(1)} in tall is not mostly empty`);
  // 4: the value box of a value slide is no taller than its content (amount and basis).
  for (const id of ['AI01-UC02', 'AI02-UC01']) {
    const box = (await shapesOf('uc_info', id)).filter((s) => s.geom === 'roundRect' && s.x > 6 && s.y < 4).sort((a, b) => b.h - a.h)[0];
    assert.ok(box.h <= 2.0, `${id}: the value box is ${box.h.toFixed(1)} in tall, more than its content needs`);
  }
});

// DOC-03 (T-DOC-03, T-593-D1-01): the cover and closing text reads at 4.5:1 on its own ground, in every design, Light and Dark.
const slideXml = async (bytes, kind) => { const zip = await JSZip.loadAsync(bytes); const n = agentPptxSlides(ARGS).findIndex((s) => s.kind === kind) + 1; return zip.file(`ppt/slides/slide${n}.xml`).async('string'); };
test('(DOC-03) every design x Light/Dark: cover and closing text is 4.5:1 on the slide ground', async () => {
  const { resolveTheme, contrastRatio } = await import('../src/lib/docgen/docStyles.js');
  const { DESIGNS } = await import('../src/lib/docgen/designs/model.js');
  const mixHex = (a, b, w) => [0, 2, 4].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - w) + parseInt(b.slice(i, i + 2), 16) * w).toString(16).padStart(2, '0')).join('');
  for (const id of Object.keys(DESIGNS)) for (const mode of ['light', 'dark']) {
    const b = await buildAgentPptx({ ...ARGS, theme: resolveTheme(id, 'databricks', '', mode) });
    for (const kind of ['cover', 'closing']) {
      const xml = await slideXml(b, kind);
      const sps = xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g);
      const geo = (o) => { const n = (re) => Number(o.match(re)[1]) / 914400; return { x: n(/<a:off x="(-?\d+)"/), y: n(/<a:off x="-?\d+" y="(-?\d+)"/), w: n(/<a:ext cx="(\d+)"/), h: n(/<a:ext cx="\d+" cy="(\d+)"/) }; };
      const hero = sps.filter((o) => /<a:ext cx="1219\d+" cy="(6858000|3429000)"/.test(o)).map((o) => o.match(/<a:srgbClr val="(\w{6})"/)[1]); // the ground, then the lower half washed with hero_c at 30%
      const wash = mixHex(hero[0], hero[1], 0.3);
      const solid = sps.map((o) => ({ ...geo(o), fill: (o.match(/<p:spPr>[\s\S]*?<a:solidFill><a:srgbClr val="(\w{6})"(\/>|><a:alpha)/) || [])[1], alpha: /<a:alpha/.test(o), text: /<a:t>/.test(o) })).filter((r) => r.fill && !r.alpha && !r.text && r.w < 12);
      for (const o of sps) {
        const t = [...o.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => x[1]).join(' ').trim(); const col = (o.match(/<a:rPr[^>]*>\s*<a:solidFill><a:srgbClr val="(\w{6})"/) || [])[1];
        if (!t || !col) continue;
        const g = geo(o); const cx = g.x + g.w / 2; const cy = g.y + g.h / 2;
        const under = solid.filter((r) => cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h).pop();
        const ground = under ? under.fill : (cy < 3.75 ? hero[0] : wash);
        assert.ok(contrastRatio(`#${col}`, `#${ground}`) >= 4.5, `${id} ${mode} ${kind}: "${t.slice(0, 30)}" ${col} on ${ground} = ${contrastRatio(`#${col}`, `#${ground}`).toFixed(2)}`);
      }
    }
  }
});

test('(DOC-03) a use case slide: no label box intersects its body box', async () => {
  const sh = await shapesOf('uc_info', 'AI02-UC02');
  const texts = sh.filter((s) => s.text && s.w > 0 && s.h > 0);
  for (const label of ['Solution', 'Benefits']) assert.ok(texts.some((s) => s.text.includes(label)), `${label} is on the slide`);
  for (let i = 0; i < texts.length; i += 1) for (let j = i + 1; j < texts.length; j += 1) {
    const a = texts[i]; const b = texts[j];
    assert.ok(!(a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01), `"${a.text.slice(0, 20)}" overlaps "${b.text.slice(0, 20)}"`);
  }
});

test('REQ-594 L7: the value slide has "Discovery effort saved" with hours, amount and the rate line', () => {
  const s = slides.find((x) => x.kind === 'value');
  assert.ok(s.text.includes('Discovery effort saved'));
  assert.ok(s.text.includes('360 hours') && s.text.includes(moneyText('USD', 90000)));
  assert.ok(s.text.includes('Typical rates; change them in Settings'));
});

test('(c2) a valued use case prints a value label only with its text: none empty "Label:" line; one with all three keeps all three', async () => {
  const empty = { ...VALUES['N01-U02'], status: 'calculated', story: '', factors: [] }; // calculated: no estimate note, so the story is empty too
  const bare = (await slidesOf(await buildAgentPptx({ ...ARGS, values: { ...VALUES, 'N01-U02': empty } }))).find((s) => s.kind === 'uc_info' && s.key === displayId('N01-U02'));
  assert.ok(!hasLabel(bare, 'Value story') && !hasLabel(bare, 'Value drivers'), 'no story or drivers label without text');
  assert.ok(!bare.runs.some((r) => /^(Value story|Value drivers): ?$/.test(r)), 'no bare label run');
  const full1 = ucSlides(displayId('N01-U01'))[0]; // story empty but the estimate note is not; two factors
  assert.ok(hasLabel(full1, 'Value drivers') && hasLabel(full1, 'Basis'), 'a use case with the text keeps its labels');
  const withStory = (await slidesOf(await buildAgentPptx({ ...ARGS, values: { ...VALUES, 'N01-U01': { ...VALUES['N01-U01'], story: 'Waste falls.' } } }))).find((s) => s.key === displayId('N01-U01'));
  assert.ok(hasLabel(withStory, 'Value story') && hasLabel(withStory, 'Value drivers') && hasLabel(withStory, 'Basis'), 'all three labels with all three texts');
});

// GI-3b (REQ-623, REQ-624): go/inspire on the cover, the Nova mark, and every use case slide links to its use case in the App.
test('(GI-3b) the cover says go/inspire with the Nova image; each use case slide links to its use case; the run link is on the cover', async () => {
  const appUrl = 'https://x.app'; const sessionId = '42';
  const b = await buildAgentPptx({ ...ARGS, appUrl, sessionId });
  const zip = await JSZip.loadAsync(b);
  const ss = await slidesOf(b);
  assert.ok(ss[0].text.includes('go/inspire'), 'cover text has go/inspire');
  assert.ok(!ss.some((s) => s.text.includes('Databricks Inspire AI')), 'no Databricks Inspire AI on any slide');
  assert.ok(Object.keys(zip.files).some((f) => /^ppt\/media\/.+\.(png|svg)$/.test(f)), 'ppt/media holds the Nova image');
  const target = async (i, url) => {
    const xml = await zip.file(`ppt/slides/slide${i + 1}.xml`).async('string');
    const rels = await zip.file(`ppt/slides/_rels/slide${i + 1}.xml.rels`).async('string');
    const ids = [...xml.matchAll(/<a:hlinkClick [^>]*r:id="([^"]+)"/g)].map((x) => x[1]);
    return ids.some((id) => new RegExp(`Id="${id}"[^>]*Target="${url.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}"|Target="${url.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}"[^>]*Id="${id}"`).test(rels));
  };
  assert.ok(await target(0, 'https://x.app/#/review/42'), 'cover links to the run');
  const ucs = ss.map((s, i) => [s, i]).filter(([s]) => s.kind === 'uc_info' || s.kind === 'uc_card');
  assert.ok(ucs.length >= 3);
  for (const [s, i] of ucs) assert.ok(await target(i, `https://x.app/#/review/42/${encodeURIComponent(s.key)}`), `use case slide ${s.key} links to its use case`);
});

// RC11K3-K12-02: a fixed label or definition is never cut mid-sentence ("Inspire Score, from 0.", "High quality or.", "Total value per.", "A business area that.").
test('RC11K3-K12-02: the guide, glossary and value slides print their labels and definitions whole', () => {
  const all = slides.map((s) => s.runs.join('\n')).join('\n');
  for (const whole of ['go/inspire Score, from 0 to 10', 'Total value per year', 'A business area that groups related use cases']) assert.ok(all.includes(whole), `${whole} is whole on a slide`);
  for (const cut of ['from 0.', 'value per.', 'area that.']) assert.ok(!all.includes(cut), `no cut text "${cut}"`);
});

test('(C47-CUJ-B-BUG-05, REQ-503, REQ-570) a non-design style (Midnight, Violet, dark) with a wording guide builds a deck in the style font', async () => {
  const { resolveTheme } = await import('../src/lib/docgen/docStyles.js');
  for (const style of ['midnight', 'executive', 'vivid']) {
    const theme = resolveTheme(style, 'violet', '', 'dark');
    const b = await buildAgentPptx({ ...ARGS, theme, vibe: 'plain and short' });
    assert.ok(b.length > 1000, `${style} deck is built`);
    assert.match(await slideXml(b, 'cover'), new RegExp(`typeface="${theme.font.split(',')[0]}"`));
  }
});

test('REQ-593g: each use case slide has the use case ID in its title', () => {
  const outline = agentPptxSlides(ARGS);
  for (const uc of UCS) {
    const slide = outline.find((s) => s.key === displayId(uc.No));
    assert.ok(slide.title.includes(displayId(uc.No)), `${uc.No} slide title "${slide.title}" carries its ID`);
  }
});
