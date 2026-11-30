// C25 (REQ-559 part 2): the agent's original presentation deck plus value, with pptxgenjs.
// A port of the agent's _build_presentation_deck and its _deck_* slides (6a7361a39, app/agent/agent/dbx_inspire_ai_agent.ipynb),
// reading the shared agent document model (agentModel.js). Same slides and order; each use case slide adds the value a year with
// its basis and estimate note, and one value slide sits after the last domain and before the index.
// Every slide's first shape is named slide:<kind>[:<key>] so the slide sequence can be read back from the file.
import PptxGenJS from 'pptxgenjs';
import { purposeParas, domainsListOf, storyPick } from './storyParts.js';
import { buildAgentModel, agentOutline, DOC_COLORS as C, DOC_INDEX_COLUMNS, DOC_QUALITY_ORDER, DOC_VALUE_LEFT, DOC_BRAND, qualityColor } from './agentModel.js';

const W = 13.333;
const S = { numeral: 60, hero: 44, display: 32, title: 28, card_title: 28, heading: 16, lead: 16, body: 14 }; // C26: titles 28-32, labels 14, body 14-16, hero 40-60; nothing below 14 pt
const CT = 1.5; const CB = 6.95; // content area top and bottom (the master keeps the footer below CB)
const FONT = 'DM Sans'; const INK = '14263A'; // the template master (~/claude/template DECK_DESIGN_RULES.md, deck_helpers FONT)
const ICONS = ['gear6', 'lightningBolt', 'upArrow', 'diamond', 'star5', 'cloud', 'heart', 'sun'];
const W_ = (t, n) => { // about n words, ending where a sentence or clause ends: whole sentences up to n words; a longer first sentence stops before its last clause word (, ; : that which so) within n words, with a full stop
  const out = []; let used = 0;
  for (const sent of String(t ?? '').trim().replace(/\s+/g, ' ').match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || []) {
    const q = sent.trim(); const c = q.split(' ').length;
    if (out.length && used + c > n) break;
    if (!out.length && c > n) {
      const w = q.split(' '); let k = 0; const lo = Math.max(5, Math.ceil(n / 2));
      for (let i = lo; i <= Math.min(n, c - 1); i += 1) if (/[,;:]$/.test(w[i - 1]) || /^(that|which|so)$/.test(w[i])) k = i;
      for (let i = n + 1; !k && i < c; i += 1) if (/[,;:]$/.test(w[i - 1])) k = i; // no clause end within n words: the first one after
      for (let i = lo; !k && i < c; i += 1) if (/^(that|which|so|and|before)$/.test(w[i])) k = i;
      out.push(k ? `${w.slice(0, k).join(' ').replace(/[,;:]$/, '')}.` : q); break;
    }
    out.push(q); used += c;
  }
  return out.join(' ');
};
const nWords = (t) => String(t ?? '').split(/\s+/).filter(Boolean).length;
const INDEX_ROWS = 12; // _DOC_PPTX_INDEX_ROWS
const FOUNDATION_ROWS = 6; // _DOC_PPTX_FOUNDATION_ROWS
const DECK_ALL = 15; // _DOC_TOP_LIMIT["deck_all"]: up to this many use cases, every one gets its slides
const ACCENTS = [C.teal, C.coral, C.gold, C.teal_mid, C.green, C.amber];
const MODES = [['Good', 'value_mode_good', 'doc_mode_good_body'], ['High', 'value_mode_high', 'doc_mode_high_body'], ['Ultra High', 'value_mode_ultra_high', 'doc_mode_ultra_body']];
const chipW = (label) => Math.min(4.6, 0.45 + String(label).length * 0.11);
// Height in inches of text set at size pt in a box w inches wide (average glyph 0.52 em, line 1.2 em): lets a block get the box it needs instead of shrinking.
const LINE = (size) => (size * 1.22) / 72;
const linesOf = (text, w, size) => String(text ?? '').split('\n').reduce((n, part) => n + Math.max(1, Math.ceil((part.length * size * 0.007) / Math.max(0.5, w - 0.12))), 0);
const heightOf = (paras, w, size, gap = 0.06) => (Array.isArray(paras) ? paras : [paras]).reduce((h, p, i) => h + linesOf(Array.isArray(p) ? p.map((r) => r[0]).join('') : p, w, size) * LINE(size) + (i ? gap : 0), 0) + 0.08;

// The biggest size of the list at which the text fits the box (never below the last, 14 pt).
const pick = (paras, w, h, sizes = [20, 18, 16, 14]) => sizes.find((z) => heightOf(paras, w, z) <= h) || sizes[sizes.length - 1];

class Deck {
  constructor(m) {
    this.m = m; this.T = m.T; this.rtl = m.rtl;
    this.pptx = new PptxGenJS();
    this.pptx.layout = 'LAYOUT_WIDE';
    this.pptx.defineSlideMaster({ title: 'INSPIRE_DECK', background: { color: C.white },
      objects: [{ rect: { x: 0, y: 7.05, w: W, h: 0.02, fill: { color: C.line } } },
        { text: { text: DOC_BRAND.wordmark, options: { x: 0.5, y: 7.1, w: 5, h: 0.3, fontFace: FONT, fontSize: 12, color: INK } } }],
      slideNumber: { x: 12.3, y: 7.1, w: 0.55, h: 0.3, fontFace: FONT, fontSize: 12, color: INK } });
    if (m.rtl) this.pptx.rtlMode = true;
    this.slides = [];
  }
  mx(x, w) { return this.rtl ? W - x - w : x; }
  kicker(v) { return this.m.latinDisplay ? String(v ?? '').toUpperCase() : String(v ?? ''); }
  ltr(v) { return this.rtl ? `‎${v}‎` : String(v); }
  align(a = 'start') { return a === 'center' ? 'center' : (a === 'start') !== this.rtl ? 'left' : 'right'; }
  new(kind, title, { key = '', background = C.white, dark = false } = {}) {
    const s = this.pptx.addSlide({ masterName: 'INSPIRE_DECK' });
    s.background = { color: background };
    s.addShape('rect', { x: 0, y: 0, w: 0.01, h: 0.01, fill: { color: C.white, transparency: 100 }, line: { type: 'none' }, objectName: `slide:${kind}${key === '' ? '' : `:${key}`}` });
    if (dark) s.addShape('rect', { x: 0, y: 0, w: W, h: 7.5, fill: { color: C.teal_dark }, line: { type: 'none' } });
    if (dark) s.addShape('rect', { x: 0, y: 3.75, w: W, h: 3.75, fill: { color: C.teal_mid, transparency: 70 }, line: { type: 'none' } });
    this.slides.push({ kind, ...(key === '' ? {} : { key: String(key) }), title: String(title ?? '') });
    return s;
  }
  rect(s, x, y, w, h, fill, { radius = 0, line = null, alpha = null, oval = false, name } = {}) {
    s.addShape(oval ? 'ellipse' : radius ? 'roundRect' : 'rect', {
      x: this.mx(x, w), y, w, h, fill: { color: fill, transparency: alpha === null ? 0 : Math.round((1 - alpha) * 100) },
      line: line ? { color: line[0], width: line[1] } : { type: 'none' }, ...(radius ? { rectRadius: radius } : {}), ...(name ? { objectName: name } : {}),
    });
  }
  // paragraphs: a string, a list of strings, or a list of paragraphs, each a list of [text, options] runs.
  text(s, x, y, w, h, paragraphs, { size = S.body, color = C.body, bold = false, italic = false, align = 'start', anchor = 'top', spacing = 4, name } = {}) {
    const paras = (Array.isArray(paragraphs) ? paragraphs : [paragraphs]).map((p) => (Array.isArray(p) ? p : [[p, {}]]));
    const runs = [];
    paras.forEach((p, i) => p.forEach(([t, o = {}], j) => runs.push({
      text: String(t ?? ''), options: { bold: o.bold ?? bold, italic: o.italic ?? italic, color: o.color || color, ...(j === p.length - 1 && i < paras.length - 1 ? { breakLine: true } : {}) },
    })));
    s.addText(runs, { x: this.mx(x, w), y, w, h, fontSize: size, color, align: this.align(align), valign: anchor, margin: 0.04, paraSpaceAfter: paras.length > 1 ? spacing : 0,
      ...(this.rtl ? { rtlMode: true } : {}), ...(name ? { objectName: name } : {}) });
  }
  wordmark(s, x, y, h, light) {
    this.rect(s, x, y + h / 2 - 0.07, 0.14, 0.14, C.gold, { oval: true });
    this.text(s, x + 0.22, y, 4.0, h, [[[`${DOC_BRAND.maker} `, { color: light ? C.mint2 : C.muted }], [DOC_BRAND.product, { color: light ? C.white : C.teal, bold: true }]]], { size: S.heading, anchor: 'middle' });
  }
  header(s, title) {
    this.text(s, 0.6, 0.4, 12.13, 0.7, title, { size: S.title, color: C.ink, bold: true, anchor: 'middle' });
    this.rect(s, 0.6, 1.15, 0.6, 0.06, C.gold);
  }
  // cells of a box [x, y, w, h]: n cells in cols columns, each handed to fn(i, x, y, w, h).
  grid([x, y, w, h], n, cols, gap, fn) {
    const rows = Math.max(1, Math.ceil(n / cols)); const cw = (w - gap * (cols - 1)) / cols; const ch = (h - gap * (rows - 1)) / rows;
    for (let i = 0; i < n; i += 1) fn(i, x + (i % cols) * (cw + gap), y + Math.floor(i / cols) * (ch + gap), cw, ch);
  }
  // a filled circle with a white icon shape, or a short label (a rank, a step number) inside.
  badge(s, x, y, size, fill, icon) {
    if (/^\d{1,3}$/.test(icon)) { // the label sits in the circle itself: one shape
      s.addText(icon, { shape: 'ellipse', x: this.mx(x, size), y, w: size, h: size, fill: { color: fill }, line: { type: 'none' }, fontSize: size >= 0.8 ? S.heading : S.body, color: C.white, bold: true, align: 'center', valign: 'middle', margin: 0, ...(this.rtl ? { rtlMode: true } : {}) });
      return;
    }
    this.rect(s, x, y, size, size, fill, { oval: true });
    const g = size * 0.46;
    s.addShape(icon, { x: this.mx(x + (size - g) / 2, g), y: y + (size - g) / 2, w: g, h: g, fill: { color: C.white }, line: { type: 'none' } });
  }
  lead(s, text, italic = false) {
    if (!text) return CT;
    this.text(s, 0.6, 1.3, 12.13, 0.4, text, { color: C.muted, italic });
    return 1.8;
  }
  tile(s, x, y, w, h, value, label, { fill = C.sand, valueSize = 24, name } = {}) {
    this.rect(s, x, y, w, h, fill, { radius: 0.12, name });
    this.text(s, x + 0.1, y + 0.04, w - 0.2, h * 0.56, String(value), { size: valueSize, color: C.teal, bold: true, align: 'center', anchor: 'middle' });
    this.text(s, x + 0.1, y + h * 0.58, w - 0.2, h * 0.4, label, { color: C.muted, align: 'center' });
  }
  chip(s, x, y, w, label, fill, color) {
    this.rect(s, x, y, w, 0.34, fill, { radius: 0.17 });
    this.text(s, x + 0.08, y, w - 0.16, 0.34, label, { color, bold: true, align: 'center', anchor: 'middle' });
  }
  // _deck_index_table: rank, ID, title, domain, quality pill, Inspire Score.
  indexTable(s, views, y, bottom = 6.98) {
    const T = this.T;
    let cols = DOC_INDEX_COLUMNS.map(([k, labelKey, w]) => [k, labelKey ? T(labelKey) : 'ID', w * 12.13]);
    if (this.rtl) cols = [...cols].reverse();
    const center = (k) => ['rank', 'quality', 'inspire_score'].includes(k);
    const head = cols.map(([k, l]) => ({ text: l, options: { bold: true, color: C.white, fill: { color: C.teal }, align: center(k) ? 'center' : this.align() } }));
    const rows = views.map((v, i) => cols.map(([k]) => {
      const flag = v.coverage ? `${v.coverage[0]} · ` : '';
      const base = { fill: { color: i % 2 ? C.sand3 : C.white }, align: center(k) ? 'center' : this.align() };
      if (k === 'quality') return { text: v.quality || T('doc_not_scored'), options: { ...base, bold: true, color: C.white, fill: { color: qualityColor(v.quality) } } };
      const val = { rank: String(v.rank), id: v.id, title: `${flag}${v.title}`, domain: v.domain, inspire_score: this.ltr(v.metrics[1][2]) }[k];
      const style = { rank: [C.teal, true], id: [C.coral, true], title: [C.ink, false], domain: [C.body, false], inspire_score: [C.teal, true] }[k];
      return { text: val, options: { ...base, color: style[0], bold: style[1] } };
    }));
    const rowH = Math.max(0.3, Math.min(0.8, (bottom - y - 0.42) / Math.max(1, rows.length)));
    const titleW = (cols.find((c) => c[0] === 'title') || [0, 0, 5])[2];
    const longest = Math.max(0, ...views.map((v) => String(v.title).length));
    const fontSize = rowH >= 0.38 && longest * 0.125 < titleW - 0.2 ? 16 : S.body;
    s.addTable([head, ...rows], { x: 0.6, y, w: 12.13, colW: cols.map((c) => c[2]), h: 0.42 + rowH * rows.length, rowH: [0.42, ...rows.map(() => rowH)], fontSize, valign: 'middle',
      border: { type: 'none' }, margin: 0.05, ...(this.rtl ? { rtlMode: true } : {}) });
  }
}

function cover(d, m) {
  const T = m.T;
  const s = d.new('cover', T('pptx_main_title'), { dark: true });
  for (const [x, y, size, alpha] of [[8.9, 0.25, 4.2, 0.08], [10.3, 0.45, 2.7, 0.1], [8.2, 3.6, 2.3, 0.07], [10.7, 4.6, 2.5, 0.08]]) d.rect(s, x, y, size, size, C.white, { oval: true, alpha });
  d.rect(s, 11.05, 1.25, 0.62, 0.62, C.gold, { oval: true, alpha: 0.9 });
  d.wordmark(s, 0.75, 0.45, 0.42, true);
  if (m.logo?.dataUrl) s.addImage({ data: m.logo.dataUrl, x: 10.9, y: 0.4, w: 1.9, h: 0.8, sizing: { type: 'contain', w: 1.9, h: 0.8 }, objectName: 'cover:logo' }); // C28 (REQ-572)
  d.text(s, 0.75, 1.12, 8.6, 0.32, d.kicker(`${T('doc_catalog_kicker')} · ${d.ltr(m.date)}`), { color: C.mint2, bold: true });
  d.text(s, 0.75, 1.5, 8.3, 1.75, T('pptx_main_title'), { size: S.hero, color: C.white, bold: true });
  d.text(s, 0.75, 3.35, 8.3, 0.34, T('doc_prepared_for'), { size: S.lead, color: C.mint2 });
  d.text(s, 0.75, 3.67, 8.3, 0.72, m.businessName, { size: S.display, color: C.gold, bold: true });
  if (m.mode) {
    const label = `${T('doc_quality_mode')}: ${m.modeLabel}`;
    const w = Math.min(5.5, chipW(label) + 0.3);
    d.rect(s, 0.75, 4.5, w, 0.42, C.gold, { radius: 0.21 });
    d.text(s, 0.85, 4.5, w - 0.2, 0.42, label, { color: C.gold_ink, bold: true, align: 'center', anchor: 'middle' });
  }
  m.headline.slice(0, 3).forEach(([value, label], i) => {
    const x = 0.75 + i * 2.85;
    d.rect(s, x, 5.15, 2.65, 1.3, C.white, { radius: 0.14, alpha: 0.12 });
    d.text(s, x + 0.2, 5.2, 2.25, 0.7, value, { size: S.display, color: C.white, bold: true, anchor: 'middle' });
    d.text(s, x + 0.2, 5.9, 2.25, 0.5, label, { color: C.mint2, bold: true });
  });
  d.text(s, 0.75, 6.75, 11.8, 0.32, m.generatedBy, { color: C.mint2 });
}

function contents(d, m) {
  const s = d.new('contents', m.T('doc_contents'));
  d.header(s, m.T('doc_contents'));
  const T = m.T; const base = agentOutline(m); const at = base.findIndex((o) => o[0] === 'executive') + 1; // the PDF's contents: purpose and domains list follow the executive summary
  const outline = [...base.slice(0, at), ['purpose', T('doc_purpose_title'), T('doc_purpose_kicker')], ['domainslist', T('doc_domains_list_title'), `${m.domains.length} ${T('doc_domains')}`], ...base.slice(at)];
  const subs = outline.reduce((n, o) => n + nWords(o[1]) + nWords(o[2]), 1) <= 60; // whole titles; the subtitles only when every one fits the 60-word slide
  const rows = Math.ceil(outline.length / 3); const tw = (12.13 - 0.3) / 3 - 1.15; const th = (CB - CT - 0.15 * (rows - 1)) / rows - 0.2;
  const size = Math.min(...outline.map((o) => pick(o[1], tw, subs ? th * 0.5 : th, [20, 18, 16, 14])));
  d.grid([0.6, CT, 12.13, CB - CT], outline.length, 3, 0.15, (i, x, y, w, h) => { // 3 columns: 12 entries fit 4 rows
    const [, title, subtitle] = outline[i];
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.badge(s, x + 0.2, y + (h - 0.7) / 2, 0.7, ACCENTS[i % ACCENTS.length], ICONS[i % ICONS.length]);
    d.text(s, x + 1.05, y + 0.1, w - 1.15, subs ? h * 0.5 : h - 0.2, title, { size, color: C.ink, bold: true, anchor: 'middle' });
    if (subs) d.text(s, x + 1.05, y + h * 0.6, w - 1.15, h * 0.3, subtitle, { color: C.muted });
  });
}

// _deck_summary: the first paragraph of the summary and the headline numbers as tiles.
function summary(d, m) {
  const T = m.T;
  const s = d.new('summary', T('pdf_exec_summary'));
  d.header(s, T('pdf_exec_summary'));
  d.rect(s, 0.6, CT, 8.35, CB - CT, C.sand, { radius: 0.14 });
  d.rect(s, 0.6, CT, 0.1, CB - CT, C.teal);
  const first = m.executive.slice(0, 2).map((p) => W_(p, 22));
  d.text(s, 0.95, CT + 0.2, 7.75, CB - CT - 0.4, first, { size: 22, spacing: 10 });
  d.grid([9.2, CT, 3.53, CB - CT], m.headline.length, 1, 0.15, (i, x, y, w, h) => d.tile(s, x, y, w, h, m.headline[i][0], m.headline[i][1], { valueSize: 32 }));
}

function guide(d, m) {
  const T = m.T;
  const s = d.new('guide', T('doc_how_to_read'));
  d.header(s, T('doc_how_to_read'));
  const mode = MODES.find((x) => x[0] === m.mode) || MODES[0];
  const cards = [[T('doc_inspire_score_title'), T('doc_inspire_score_body')], [T('doc_quality_tiers_title'), T('doc_quality_tiers_body')],
    [T(mode[1]), T(mode[2])], [T('doc_elite_score_title'), T('doc_elite_score_body')]];
  d.grid([0.6, CT, 12.13, CB - CT], 4, 2, 0.2, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.badge(s, x + 0.3, y + 0.3, 0.9, ACCENTS[i], ICONS[i + 4]);
    d.text(s, x + 1.4, y + 0.3, w - 1.6, 0.9, W_(cards[i][0], 4), { size: 20, color: C.ink, bold: true, anchor: 'middle' });
    d.text(s, x + 0.3, y + 1.4, w - 0.6, h - 1.6, W_(cards[i][1], 8), { size: 18 });
  });
}

function portfolio(d, m) {
  const T = m.T;
  const s = d.new('portfolio', T('doc_portfolio_glance'));
  d.header(s, T('doc_portfolio_glance'));
  d.rect(s, 0.6, 1.8, 7.0, 4.95, C.white, { radius: 0.14, line: [C.line, 1] });
  d.text(s, 0.85, 1.95, 6.5, 0.36, T('doc_per_domain'), { size: S.heading, color: C.ink, bold: true });
  const limit = 11;
  const shown = m.domains.slice(0, m.domains.length <= limit ? limit : limit - 1);
  const peak = Math.max(1, ...m.domains.map((x) => x.useCases.length));
  const step = Math.min(0.55, 4.2 / Math.max(1, shown.length + (m.domains.length > shown.length ? 1 : 0)));
  shown.forEach((dom, i) => {
    const y = 2.45 + i * step;
    d.text(s, 0.85, y, 2.5, step, dom.name, { size: 16, color: C.ink, anchor: 'middle' });
    d.rect(s, 3.4, y + step / 2 - 0.075, 3.25, 0.15, C.sand2, { radius: 0.07 });
    d.rect(s, 3.4, y + step / 2 - 0.075, Math.max(0.08, (3.25 * dom.useCases.length) / peak), 0.15, C.teal, { radius: 0.07 });
    d.text(s, 6.75, y, 0.7, step, String(dom.useCases.length), { size: 16, color: C.teal, bold: true, anchor: 'middle', align: 'end' });
  });
  if (m.domains.length > shown.length) d.text(s, 0.85, 2.45 + shown.length * step, 6.5, step, `+${m.domains.length - shown.length} ${T('doc_domains')}`, { size: 16, color: C.muted, anchor: 'middle' });
  d.rect(s, 7.85, 1.8, 4.88, 4.95, C.sand, { radius: 0.14 });
  d.text(s, 8.1, 1.95, 4.4, 0.36, T('doc_quality_distribution'), { size: S.heading, color: C.ink, bold: true });
  const total = Math.max(1, m.qualityRows.reduce((a, r) => a + r[1], 0));
  let x = 8.1;
  for (const [label, n] of m.qualityRows) { const w = (4.38 * n) / total; d.rect(s, x, 2.5, w, 0.4, qualityColor(label)); x += w; }
  const qrows = m.qualityRows.slice(0, 8); const qstep = Math.min(0.7, 3.6 / Math.max(1, qrows.length));
  qrows.forEach(([label, n, name], i) => {
    const y = 3.05 + i * qstep;
    d.rect(s, 8.12, y + qstep / 2 - 0.1, 0.2, 0.2, qualityColor(label), { oval: true });
    d.text(s, 8.45, y, 3.2, qstep, name, { size: 18, color: C.ink, anchor: 'middle' });
    d.text(s, 11.7, y, 0.8, qstep, String(n), { size: 24, color: C.teal, bold: true, anchor: 'middle', align: 'end' });
  });
}


function topIndex(d, m, deckCount) {
  const T = m.T;
  const s = d.new('top_index', T('doc_top_use_cases'));
  d.header(s, T('doc_top_use_cases'));
  const note = m.total > deckCount ? T('doc_deck_scope', { count: deckCount, total: m.total }) : T('doc_deck_scope_all', { total: m.total });
  d.indexTable(s, m.ranked.slice(0, INDEX_ROWS), d.lead(s, note, true));
}

function domainSlide(d, m, dom) {
  const T = m.T;
  const number = String(dom.index).padStart(2, '0');
  const s = d.new('domain', dom.name, { key: dom.index });
  d.rect(s, 0.6, 0.4, 12.13, 1.7, C.teal_dark, { radius: 0.14 });
  d.text(s, 0.85, 0.55, 1.8, 1.4, number, { size: S.numeral, color: C.mint2, bold: true, anchor: 'middle' });
  d.text(s, 2.7, 0.55, 4.0, 1.4, W_(dom.name, 5), { size: S.title, color: C.white, bold: true, anchor: 'middle' });
  const stats = dom.stats.slice(0, 3);
  d.grid([6.9, 0.65, 5.63, 1.1], stats.length, 3, 0.15, (i, x, y, w, h) => d.tile(s, x, y, w, h, stats[i][0], W_(stats[i][1], 3), { fill: C.white }));
  d.rect(s, 0.6, 2.3, 12.13, 1.3, C.sand, { radius: 0.14 });
  d.badge(s, 0.85, 2.3 + 0.25, 0.85, C.teal, 'gear6');
  d.text(s, 1.95, 2.35, 10.6, 1.25, W_(dom.overview, 18), { size: 18, anchor: 'middle' });
  const top = dom.top.slice(0, 3);
  d.text(s, 0.6, 3.68, 12.13, 0.34, T('doc_top_opportunities'), { size: S.heading, color: C.ink, bold: true });
  d.grid([0.6, 4.1, 12.13, CB - 4.1], top.length, Math.max(1, top.length), 0.2, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.white, { radius: 0.14, line: [C.line, 1] });
    d.rect(s, x, y, w, 0.1, ACCENTS[i % ACCENTS.length]);
    const one = top.length === 1; // one opportunity: badge, title and score side by side across the width
    d.badge(s, x + 0.3, one ? y + (h - 0.8) / 2 : y + 0.35, 0.8, ACCENTS[i % ACCENTS.length], String(top[i].rank));
    if (one) d.text(s, x + 1.4, y + 0.2, w - 4.4, h - 0.3, W_(top[i].title, 6), { size: S.display, color: C.ink, bold: true, anchor: 'middle' });
    else d.text(s, x + 0.3, y + 1.3, w - 0.6, h - 2.2, W_(top[i].title, 6), { size: 18, color: C.ink, bold: true });
    d.text(s, one ? x + w - 3.0 : x + 0.3, one ? y + 0.2 : y + h - 0.8, one ? 2.7 : w - 0.6, one ? h - 0.3 : 0.6, d.ltr(top[i].metrics[1][2]), { size: S.display, color: C.teal, bold: true, anchor: 'middle', align: one ? 'end' : 'start' });
  });
}

const CM = 0.5; const CW = W - 2 * CM; // use case slides: 0.5 in margins
const parseMoney = (t) => {
  const m = /([\d,]*\.?\d+)\s*([KMB])?/i.exec(String(t));
  return m ? Number(m[1].replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1) : 0;
};

// The use case slide header: rank badge and title; returns the words it puts on the slide.
function ucHead(d, s, v) {
  d.badge(s, CM, 0.3, 0.8, { elite: C.gold, coverage: C.coral }[v.kind] || C.teal, String(v.rank));
  d.text(s, 1.55, 0.2, W - CM - 1.55, 0.7, W_(v.title, 7), { size: 24, color: C.ink, bold: true, anchor: 'middle' });
  // The ribbons and the notebook button: one row under the title, squeezed to fit the margins.
  const pills = [[v.meetsBar, C.green, C.white], [v.star, C.gold, C.gold_ink], [v.coverage?.[0], C.coral, C.white], [v.notebook && `${d.m.T('doc_open_notebook')} ↗`, C.teal, C.white]].filter((q) => q[0]);
  const fit = Math.min(1, (W - CM - 1.55 - 0.1 * pills.length) / Math.max(1, pills.reduce((n, q) => n + chipW(q[0]), 0))); let x = 1.55;
  for (const [label, fill, color] of pills) { const w = chipW(label) * fit; d.chip(s, x, 0.95, w, label, fill, color); x += w + 0.1; }
  return nWords([W_(v.title, 7), ...pills.map((q) => q[0])].join(' '));
}

// REQ-593 D3 D13: What, Why we do it, Benefit and Value, each part with its own graphic. 'infographic' (agent.layout, the default) is four columns
// with icons and the value bars; 'standard' is two by two cards of heading and text.
function useCaseInfo(d, m, v) {
  const std = m.layout === 'standard';
  const s = d.new(std ? 'uc_card' : 'uc_info', v.title, { key: v.id });
  ucHead(d, s, v);
  const sol = v.narrative.find((n) => n[0] === 'solution')?.[2]; const why = v.narrative.find((n) => n[0] === 'statement')?.[2]; const ben = v.narrative.find((n) => n[0] === 'business_value')?.[2];
    const words = std ? 12 : 10; const T = m.T;
  const parts = [[T('info_why'), C.coral, 'lightningBolt', W_(why, words)], [T('info_what'), C.teal, 'gear6', W_(sol, words)], [T('info_benefit'), C.green, 'upArrow', W_(ben, words)],
    [T('info_value'), C.gold, 'diamond', v.value.text]]; // Problem/Opportunity, Solution, Benefits, Value (labels from the model); no value: the card says so, never the score
  const bars = (v.value.projection || []).map((q) => parseMoney(q.likely)); const peak = Math.max(1, ...bars);
  d.grid([CM, CT, CW, CB - CT], 4, std ? 2 : 4, 0.25, (i, x, y, w, h) => {
    const [label, color, icon, body] = parts[i]; const last = i === 3;
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.rect(s, x, y, w, 0.1, color);
    const bx = std ? x + 0.3 : x + (w - 1.0) / 2;
    d.badge(s, bx, y + 0.3, 1.0, color, icon);
    d.text(s, std ? x + 1.55 : x + 0.2, std ? y + 0.3 : y + 1.4, std ? w - 1.75 : w - 0.4, std ? 1.0 : 0.5, label, { size: S.heading, color, bold: true, anchor: 'middle', align: std ? 'start' : 'center' });
    const ty = std ? y + 1.5 : y + 2.0; const size = last ? (v.value.amount === null ? 20 : 36) : std ? 20 : 16;
    d.text(s, x + 0.25, ty, w - 0.5, last && !std && bars.length ? 0.9 : y + h - ty - 0.2, body, { size, color: last ? C.teal : C.ink, bold: last, align: std ? 'start' : last ? 'center' : 'start', anchor: last ? 'middle' : 'top', ...(last ? { name: `story-hero:${v.value.amount}` } : {}) });
    if (last && !std) bars.forEach((n, k) => { const bh = Math.max(0.12, (h - 3.4) * (n / peak)); d.rect(s, x + 0.45 + k * ((w - 0.9) / 3), y + h - 0.3 - bh, (w - 0.9) / 3 - 0.12, bh, C.gold, { radius: 0.05 }); });
  });
}

// REQ-593f: the details of one use case: what the PDF card shows beside the info slide's parts (its scores, facts and value facts), each value whole.
// The tiles follow the card order while the slide stays within 60 words; the whole card, with the info labels, is in the speaker notes.
function useCaseDetail(d, m, v) {
  const s = d.new('uc_detail', v.title, { key: v.id });
  const head = ucHead(d, s, v);
  const T = m.T; const LABEL = { statement: T('info_why'), solution: T('info_what'), business_value: T('info_benefit') };
  const all = [['id', v.id, [v.domain, v.subdomain].filter(Boolean).join(' · ')], ...v.metrics.filter((q) => ['inspire_score', 'priority_score'].includes(q[0])), ...v.facts, ...v.valueFacts.filter((f) => f[2].length).map(([k, l, items]) => [k, l, items.join('; ')])];
  let budget = 60 - head; const tiles = [];
  for (const f of all) { const n = nWords(f[1]) + nWords(f[2]); if (tiles.length < 12 && nWords(f[2]) <= 8 && n <= budget) { tiles.push(f); budget -= n; } }
  while (tiles.length > 3 && tiles.length % 3 && (tiles.length > 8 || tiles.length % 2)) tiles.pop(); // full rows only: 3 or 2 columns, so the boxes line up
  const cols = tiles.length <= 3 ? tiles.length : tiles.length % 3 ? 2 : 3; const rows = Math.ceil(tiles.length / cols); const gap = 0.2;
  const tw = (CW - gap * (cols - 1)) / cols - 0.5; const vh = (CB - CT - gap * (rows - 1)) / rows - 0.7;
  const size = Math.min(20, ...tiles.map((f) => pick(d.ltr(f[2]), tw, vh, [20, 18, 16, 14])));
  d.grid([CM, CT, CW, CB - CT], tiles.length, cols, gap, (i, x, y, w, h) => {
    const [, label, value] = tiles[i]; const accent = ACCENTS[i % ACCENTS.length];
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.rect(s, x, y, 0.1, h, accent);
    d.text(s, x + 0.3, y + 0.12, w - 0.5, 0.4, label, { color: accent === C.gold ? C.gold_ink : accent, bold: true });
    d.text(s, x + 0.3, y + 0.55, w - 0.5, h - 0.7, d.ltr(value), { size, color: C.ink, bold: true });
  });
  s.addNotes([`${v.id} ${v.title}`, ...v.narrative.map(([k, l, t]) => `${LABEL[k] || l}: ${t}`), ...v.metrics.map(([, l, t]) => `${l}: ${t}`), ...v.facts.map(([, l, t]) => `${l}: ${t}`),
    ...v.valueFacts.map(([, l, items]) => `${l}: ${items.join('; ')}`), `${T('value_at_stake')}: ${v.value.text}`].join('\n'));
}

// REQ-561 / C26: the value story slide: the hero amount with its basis and the 3-year bars, the story, and the drivers as bars.
function useCaseStory(d, m, v) {
  const T = m.T; const val = v.value;
  const s = d.new('uc_story', v.title, { key: v.id });
  ucHead(d, s, v);
  const proj = val.projection; const shown = val.factors.slice(0, 3); const side = Boolean(val.story) || shown.length > 0;
  const LW = side ? 6.0 : CW; const RX = CM + LW + 0.25; const RW = W - CM - RX; const H = CB - CT; const sh = 2.2; // a box that has no content is not drawn; the others share the height
  const heroH = proj.length ? sh : 3.4; const dy = CT + sh + 0.2; const y0 = CT + (heroH - sh) / 2;
  d.rect(s, CM, CT, LW, heroH, C.ice, { radius: 0.14 });
  d.rect(s, CM, CT, 0.09, heroH, C.teal);
  d.text(s, CM + 0.3, y0 + 0.05, LW - 0.5, 0.3, d.kicker(T('value_at_stake')), { color: C.teal_dark, bold: true });
  d.text(s, CM + 0.3, y0 + 0.35, LW - 0.5, 0.85, val.text, { size: 54, color: C.teal, bold: true, anchor: 'middle', name: `story-hero:${val.amount}` });
  d.text(s, CM + 0.3, y0 + 1.25, LW - 0.5, 0.85, [[[`${T('value_basis')}: `, { bold: true }], [W_(val.basis, 10), {}]], ...(val.note ? [[[`${T('value_note')}: `, { bold: true }], [W_(val.note, 8), {}]]] : [])], { color: C.body, spacing: 2 });
  if (proj.length) {
    d.rect(s, CM, dy, LW, CB - dy, C.ice, { radius: 0.14 });
    const nums = proj.map((q) => parseMoney(q.likely)); const peak = Math.max(1, ...nums);
    const [div] = peak >= 1e9 ? [1e9] : peak >= 1e6 ? [1e6] : peak >= 1e3 ? [1e3] : [1];
    const labels = proj.map((q) => T('value_year_n', { n: q.year })); const values = nums.map((n) => Math.round((n / div) * 100) / 100);
    s.addChart(d.pptx.charts.BAR, [{ name: T('value_likely'), labels: d.rtl ? [...labels].reverse() : labels, values: d.rtl ? [...values].reverse() : values }], {
      x: d.mx(CM + 0.3, LW - 0.6), y: dy + 0.15, w: LW - 0.6, h: CB - dy - 0.3, barDir: 'col', barGapWidthPct: 25, chartColors: [C.teal], showLegend: false,
      catAxisLabelFontSize: S.body, catAxisLabelColor: C.body, valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
      showValue: true, dataLabelFontSize: S.body, dataLabelFontBold: true, dataLabelColor: C.ink, dataLabelFormatCode: '0.0', dataLabelPosition: 'outEnd' });
  }
  const both = Boolean(val.story) && shown.length > 0; const storyH = both ? sh : H; const howY = both ? dy : CT; const howH = both ? CB - dy : H;
  if (val.story) {
    d.rect(s, RX, CT, RW, storyH, C.sand, { radius: 0.14 });
    d.badge(s, RX + 0.25, CT + 0.25, 0.7, C.coral, 'lightningBolt');
    d.text(s, RX + 1.15, CT + 0.15, RW - 1.35, storyH - 0.3, [[[`${T('value_story')}  `, { bold: true, color: C.teal }], [W_(val.story, 16), {}]]], { size: S.lead, anchor: 'middle' });
  }
  if (shown.length) {
    d.rect(s, RX, howY, RW, howH, C.white, { radius: 0.14, line: [C.line, 1] });
    d.text(s, RX + 0.25, howY + 0.1, RW - 0.5, 0.4, d.kicker(T('value_how')), { color: C.teal, bold: true });
    const rowH = Math.min(1.2, (howH - 0.7) / shown.length);
    shown.forEach((f, i) => {
      const fy = howY + 0.6 + i * rowH; const nameW = RW * 0.4; const barW = RW - nameW - 1.3;
      d.text(s, RX + 0.25, fy, nameW, rowH, W_(f.name, 3), { color: C.ink, bold: true, anchor: 'middle' });
      d.rect(s, RX + 0.25 + nameW, fy + rowH / 2 - 0.1, barW, 0.2, C.sand2, { radius: 0.1 });
      d.rect(s, RX + 0.25 + nameW, fy + rowH / 2 - 0.1, Math.max(0.06, (barW * f.share) / 100), 0.2, C.teal, { radius: 0.1 });
      d.text(s, RX + RW - 0.95, fy, 0.75, rowH, d.ltr(`${f.share}%`), { color: C.teal, bold: true, anchor: 'middle', align: 'end' });
    });
  }
}

// The value slide, after the last domain and before the index: the total, the value per domain and the top use cases.
function valueSlide(d, m) {
  const T = m.T; const v = m.value;
  const s = d.new('value', T('value_title'));
  d.header(s, T('value_title'));
  const tiles = [[v.total.text, T('value_total'), `value-total:${v.total.amount}`], [`${v.nWith}/${m.total}`, T('value_with')]];
  d.grid([0.6, CT, 12.13, 1.3], 2, 2, 0.2, (i, x, y, w, h) => d.tile(s, x, y, w, h, tiles[i][0], W_(tiles[i][1], 3), { valueSize: 32, name: tiles[i][2] }));
  const y0 = CT + 1.5; const h = CB - y0;
  d.rect(s, 0.6, y0, 5.965, h, C.white, { radius: 0.14, line: [C.line, 1] });
  d.text(s, 0.85, y0 + 0.1, 5.4, 0.4, W_(T('value_per_domain'), 3), { size: S.heading, color: C.ink, bold: true });
  const shown = v.byDomain.slice(0, 4); const peak = Math.max(1, ...shown.map((x) => x.amount)); const step = (h - 0.7) / Math.max(1, shown.length);
  shown.forEach((dom, i) => {
    const y = y0 + 0.6 + i * step;
    d.text(s, 0.85, y, 1.7, step, W_(dom.name, 2), { size: 14, color: C.ink, anchor: 'middle', name: `value-domain:${dom.amount}` });
    d.rect(s, 2.6, y + step / 2 - 0.1, 2.2, 0.2, C.sand2, { radius: 0.1 });
    if (dom.amount) d.rect(s, 2.6, y + step / 2 - 0.1, Math.max(0.06, (2.2 * dom.amount) / peak), 0.2, C.teal, { radius: 0.1 });
    d.text(s, 4.85, y, 1.45, step, dom.text, { size: 16, color: C.teal, bold: true, anchor: 'middle', align: 'end' });
  });
  d.rect(s, 6.765, y0, 5.965, h, C.sand, { radius: 0.14 });
  d.text(s, 6.95, y0 + 0.1, 5.5, 0.4, W_(T('value_top'), 3), { size: S.heading, color: C.ink, bold: true });
  const best = [...v.top.slice(0, v.without.length ? 3 : 4).map((u) => [u, true]), ...v.without.slice(0, 1).map((u) => [u, false])]; const bstep = (h - 0.7) / Math.max(1, best.length);
  best.forEach(([u, valued], i) => {
    const y = y0 + 0.6 + i * bstep;
    d.badge(s, 6.95, y + (bstep - 0.5) / 2, 0.5, valued ? ACCENTS[i % ACCENTS.length] : C.grey, valued ? String(u.rank) : 'cloud');
    d.text(s, 7.6, y, valued ? 3.3 : 2.5, bstep, W_(u.title, 4), { size: 14, color: C.ink, anchor: 'middle' });
    d.text(s, valued ? 10.9 : 10.1, y, valued ? 1.6 : 2.4, bstep, u.value.text, { size: valued ? 16 : 14, color: valued ? C.teal : C.muted, bold: valued, anchor: 'middle', align: 'end' });
  });
}

function indexSlide(d, m, chunk, page, pages) {
  const T = m.T;
  const title = T('doc_use_case_index') + (pages > 1 ? ` (${page}/${pages})` : '');
  const s = d.new('index', title, pages > 1 ? { key: page } : {});
  d.header(s, title);
  d.indexTable(s, chunk, d.lead(s, T('doc_index_lead', { count: m.total })));
}

function methodology(d, m) {
  const s = d.new('methodology', m.T('doc_methodology'));
  d.header(s, m.T('doc_methodology'));
  const steps = m.methodSteps; const per = Math.max(3, Math.floor(50 / steps.length) - 2);
  d.grid([0.6, CT, 12.13, CB - CT], steps.length, steps.length, 0.3, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.rect(s, x, y, w, 0.1, ACCENTS[i % ACCENTS.length]);
    d.badge(s, x + (w - 0.8) / 2, y + 0.35, 0.8, ACCENTS[i % ACCENTS.length], String(i + 1));
    d.text(s, x + 0.15, y + 1.4, w - 0.3, h - 1.6, W_(steps[i], per), { size: 16, align: 'center' });
    if (i < steps.length - 1) s.addShape(d.rtl ? 'leftArrow' : 'rightArrow', { x: d.mx(x + w + 0.02, 0.26), y: y + h / 2 - 0.15, w: 0.26, h: 0.3, fill: { color: C.muted }, line: { type: 'none' } });
  });
}

function glossary(d, m) {
  const s = d.new('glossary', m.T('doc_glossary'));
  d.header(s, m.T('doc_glossary'));
  const terms = m.glossary.slice(0, 4);
  d.grid([0.6, CT, 12.13, CB - CT], terms.length, 2, 0.2, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.badge(s, x + 0.25, y + 0.25, 0.6, ACCENTS[i % ACCENTS.length], String(i + 1));
    d.text(s, x + 1.0, y + 0.2, w - 1.2, 0.7, W_(terms[i][0], 2), { size: S.heading, color: C.teal, bold: true, anchor: 'middle' });
    d.text(s, x + 0.25, y + 1.05, w - 0.5, h - 1.2, W_(terms[i][1], 4), { size: 16 });
  });
}

function foundationsSlide(d, m) {
  const T = m.T;
  const s = d.new('foundations', T('doc_foundations_title'));
  d.header(s, T('doc_foundations_title'));
  const top = d.lead(s, T('doc_foundations_lead')) + 0.1;
  const rows = m.foundations.slice(0, FOUNDATION_ROWS);
  const h = Math.min(rows.length < 3 ? 2.4 : 1.1, (6.9 - top - 0.1 * (rows.length - 1)) / Math.max(1, rows.length));
  rows.forEach((r, i) => {
    const y = top + i * (h + 0.1); const accent = ACCENTS[i % ACCENTS.length];
    d.rect(s, 0.6, y, 12.13, h, C.sand, { radius: 0.12 });
    d.rect(s, 0.6, y, 0.09, h, accent);
    d.text(s, 0.85, y, 0.75, h, r.id, { size: 18, color: accent, bold: true, anchor: 'middle' });
    d.text(s, 1.65, y + 0.06, 6.3, h - 0.12, [[[r.tables, { bold: true, color: C.ink }]], ...(r.joins ? [[[r.joins, { color: C.muted }]]] : [])], { anchor: 'middle' });
    const ids = r.useCaseIds.join(', ') + (r.more ? ` (+${r.more})` : '');
    d.text(s, 8.2, y + 0.06, 4.4, h - 0.12, [[[`${r.count} `, { bold: true, color: C.teal }], [T('doc_foundation_unlocks'), { color: C.muted }]], [[ids, {}]]], { anchor: 'middle' });
  });
}


function roadmap(d, m) {
  const T = m.T;
  const s = d.new('roadmap', T('doc_roadmap'));
  d.header(s, T('doc_roadmap'));
  const steps = m.roadmap; const gap = 0.383;
  d.grid([0.6, CT, 12.13, 2.3], steps.length, steps.length, gap, (i, x, y, w, h) => {
    const accent = ACCENTS[i % 5];
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.rect(s, x, y, w, 0.09, accent);
    d.badge(s, x + 0.2, y + 0.25, 0.6, accent, String(i + 1));
    d.text(s, x + 0.2, y + 1.0, w - 0.4, h - 1.2, steps[i][0], { size: 20, color: C.ink, bold: true }); // a step is its title: the step sentences would take the slide over its word budget
    if (i < steps.length - 1) s.addShape(d.rtl ? 'leftArrow' : 'rightArrow', { x: d.mx(x + w + 0.06, 0.26), y: y + h / 2, w: 0.26, h: 0.3, fill: { color: C.muted }, line: { type: 'none' } });
  });
  const by = CT + 2.5;
  d.rect(s, 0.6, by, 12.13, CB - by, C.ice, { radius: 0.12 });
  d.rect(s, 0.6, by, 0.1, CB - by, C.teal);
  d.text(s, 0.95, by + 0.1, 11.55, CB - by - 0.2, W_(T('doc_closing_body'), 10), { size: 20, color: C.ink, anchor: 'middle' });
}

// REQ-593f: what the catalog is for (the PDF purpose page): its four paragraphs, each cut to its first sentence.
function purposeSlide(d, m) {
  const T = m.T;
  const s = d.new('purpose', T('doc_purpose_title'));
  d.header(s, T('doc_purpose_title'));
  const paras = purposeParas(m).map((p, i) => storyPick(m.story, `purpose|${i}`, p));
  d.grid([0.6, CT, 12.13, CB - CT], paras.length, 2, 0.2, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.badge(s, x + 0.3, y + 0.3, 0.8, ACCENTS[i % ACCENTS.length], ICONS[i % ICONS.length]);
    d.text(s, x + 1.4, y + 0.2, w - 1.6, h - 0.4, W_(paras[i], 11), { size: 18, anchor: 'middle' });
  });
}

// REQ-593f: the business domains list (the PDF domains-list page): each domain with its use cases, value and best score.
function domainsListSlide(d, m) {
  const T = m.T;
  const s = d.new('domains_list', T('doc_domains_list_title'));
  d.header(s, T('doc_domains_list_title'));
  const rows = domainsListOf(m.ranked).slice(0, 7); const hasValue = rows.some((r) => r.value);
  const cols = [[T('doc_dl_count'), (r) => String(r.count)], ...(hasValue ? [[T('value_year'), (r) => (r.value ? r.value.text : '-')]] : []),
    [T('doc_dl_best'), (r) => (r.bestScore === null ? '-' : r.bestScore.toFixed(1))]];
  const NX = 0.6 + 1.3; const NW = 12.13 - 1.3 - cols.length * 2.3 - 0.2; const colX = (k) => 0.6 + 12.13 - 0.2 - (cols.length - k) * 2.3;
  cols.forEach(([label], k) => d.text(s, colX(k), CT, 2.2, 0.4, label, { color: C.muted, bold: true, align: 'center' }));
  d.grid([0.6, CT + 0.5, 12.13, CB - CT - 0.5], rows.length, 1, 0.12, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.sand, { radius: 0.12 });
    d.badge(s, x + 0.25, y + (h - 0.6) / 2, 0.6, ACCENTS[i % ACCENTS.length], String(i + 1));
    d.text(s, NX, y, NW, h, W_(rows[i].domain, 4), { size: 20, color: C.ink, bold: true, anchor: 'middle' });
    cols.forEach(([, f], k) => d.text(s, colX(k), y, 2.2, h, d.ltr(f(rows[i])), { size: 20, color: C.teal, bold: true, anchor: 'middle', align: 'center' }));
  });
}

// REQ-593f: the business value disclaimer on its own slide after the value slide.
function valueDisclaimerSlide(d, m) {
  const T = m.T;
  const title = `${T('value_kicker')} · ${T('pdf_disclaimer_title')}`;
  const s = d.new('value_disclaimer', title);
  d.header(s, title);
  d.rect(s, 0.6, CT, 12.13, CB - CT, C.sand, { radius: 0.14 });
  d.rect(s, 0.6, CT, 0.1, CB - CT, C.gold);
  d.badge(s, 1.1, CT + (CB - CT - 1.2) / 2, 1.2, C.gold, 'diamond');
  d.text(s, 2.8, CT + 0.3, 9.6, CB - CT - 0.6, T('value_disclaimer'), { size: 24, color: C.ink, anchor: 'middle' });
}

function disclaimerSlide(d, m) {
  const s = d.new('disclaimer', m.disclaimerTitle);
  d.header(s, m.disclaimerTitle);
  const items = m.disclaimer.filter((x) => x !== m.T('value_disclaimer')); // the business value disclaimer has its own slide
  const per = Math.max(4, Math.floor(50 / items.length) - 2);
  d.grid([0.6, CT, 12.13, CB - CT], items.length, 1, 0.15, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.sand, { radius: 0.12 });
    d.rect(s, x, y, 0.09, h, ACCENTS[i % ACCENTS.length]);
    d.badge(s, x + 0.3, y + (h - 0.6) / 2, 0.6, ACCENTS[i % ACCENTS.length], String(i + 1));
    d.text(s, x + 1.15, y, w - 1.4, h, W_(items[i], per), { size: 18, color: C.body2, anchor: 'middle' });
  });
}

function closing(d, m) {
  const T = m.T;
  const s = d.new('closing', T('doc_closing_title'), { dark: true });
  for (const [x, y, size, alpha] of [[0.15, 3.9, 3.4, 0.08], [0.9, 4.75, 2.6, 0.08], [10.0, 0.15, 3.1, 0.07]]) d.rect(s, x, y, size, size, C.white, { oval: true, alpha });
  d.text(s, 1.5, 1.6, 10.33, 0.34, d.kicker(T('doc_next_steps')), { color: C.mint2, bold: true, align: 'center' });
  d.text(s, 1.5, 2.05, 10.33, 1.2, T('doc_closing_title'), { size: S.hero, color: C.white, bold: true, align: 'center' });
  d.text(s, 1.5, 3.3, 10.33, 0.7, m.businessName, { size: S.title, color: C.gold, bold: true, align: 'center' });
  d.text(s, 1.5, 4.15, 10.33, 0.4, m.closingSummary, { size: S.lead, color: C.mint, align: 'center' });
  d.wordmark(s, 5.3, 4.95, 0.42, true);
}

// _build_presentation_deck: the slide order of the agent deck, plus the value slide after the domains.

export function buildAgentDeck(m) {
  const d = new Deck(m);
  const chosen = new Set(m.top.map((v) => v.uc));
  const inDeck = (v) => m.total <= DECK_ALL || chosen.has(v.uc) || String(v.uc?.elite_status ?? '').toUpperCase() === 'DOMAIN_COVERAGE_PICK'
    || String(v.uc?.best_of_best ?? '').trim().toUpperCase() === 'Y';
  const deckCount = m.ranked.filter(inDeck).length;
  cover(d, m); contents(d, m); summary(d, m); purposeSlide(d, m); domainsListSlide(d, m); guide(d, m); portfolio(d, m); topIndex(d, m, deckCount);
  for (const dom of m.domains) {
    domainSlide(d, m, dom);
    for (const v of dom.useCases.filter(inDeck)) {
      useCaseInfo(d, m, v);
      useCaseDetail(d, m, v);
      if (v.value.amount !== null) useCaseStory(d, m, v);
    }
  }
  valueSlide(d, m); valueDisclaimerSlide(d, m);
  const pages = Math.max(1, Math.ceil(m.ranked.length / INDEX_ROWS));
  const per = Math.max(1, Math.ceil(m.ranked.length / pages));
  for (let p = 0; p < pages; p += 1) indexSlide(d, m, m.ranked.slice(p * per, (p + 1) * per), p + 1, pages);
  methodology(d, m); glossary(d, m);
  if (m.foundations.length) foundationsSlide(d, m);
  roadmap(d, m); disclaimerSlide(d, m); closing(d, m);
  return d;
}

// The slides of the deck with a title each, for the in-App View.
const modelOf = (args) => ({ ...(args.model || buildAgentModel(args)), layout: args.layout }); // agent.layout: 'infographic' (default) or 'standard'
export const agentPptxSlides = (args) => buildAgentDeck(modelOf(args)).slides;

// The PPTX file. In the browser a blob is the one output pptxgenjs compresses; Node has no zip blob.
export async function buildAgentPptx(args) {
  const { pptx } = buildAgentDeck(modelOf(args));
  if (typeof window !== 'undefined') return new Uint8Array(await (await pptx.exportPresentation({ compression: true })).arrayBuffer());
  return new Uint8Array(await pptx.write({ outputType: 'uint8array' }));
}
