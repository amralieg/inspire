// C25 (REQ-559 part 2): the agent's original presentation deck plus value, with pptxgenjs.
// A port of the agent's _build_presentation_deck and its _deck_* slides (6a7361a39, app/agent/agent/dbx_inspire_ai_agent.ipynb),
// reading the shared agent document model (agentModel.js). Same slides and order; each use case slide adds the value a year with
// its basis and estimate note, and one value slide sits after the last domain and before the index.
// Every slide's first shape is named slide:<kind>[:<key>] so the slide sequence can be read back from the file.
import PptxGenJS from 'pptxgenjs';
import { BRAND_NAME, NOVA_SVG, runUrl, useCaseUrl } from '../brand.js';
import { purposeParas, storyPick, fitExecSummary, execShown, EXEC_LABEL } from './storyParts.js';
import { linesOf as wrapLines } from './agentPdf.js';
import { portfolioChartSvg } from './designs/ucCharts.js';
import { fit } from './docStyles.js';
import { buildAgentModel, mix, agentOutline, DOC_COLORS as C, withDocTheme, DOC_INDEX_COLUMNS, DOC_QUALITY_ORDER, DOC_VALUE_LEFT, qualityColor } from './agentModel.js';
import { METRIC_HEX } from '../metricStyle.js';
import { withDocLanguage } from '../valueWizard.js';
import { VALUE_BRIEF } from '../valueLabels.js';

const W = 13.333;
const NOVA_URL = `data:image/svg+xml;base64,${btoa(NOVA_SVG)}`; // REQ-624: the Nova mark, drawn by pptxgenjs as an image
const S = { numeral: 60, hero: 44, display: 32, title: 28, card_title: 28, heading: 16, lead: 16, body: 14 }; // C26: titles 28-32, labels 14, body 14-16, hero 40-60; nothing below 14 pt
const CT = 1.5; const CB = 6.95; // content area top and bottom (the master keeps the footer below CB)
const FONT = 'DM Sans'; const INK = '14263A'; // the template master (~/claude/template DECK_DESIGN_RULES.md, deck_helpers FONT)
const ICONS = ['gear6', 'lightningBolt', 'upArrow', 'diamond', 'star5', 'cloud', 'heart', 'sun'];
const LEAN = /^(on|of|to|in|for|by|with|at|from|about|the|a|an|as|without|within|across|into|onto|over|under|through|between|before|after|during|per|via|than|and|or|but|nor|that|which|who|whose|where|when|while|is|are|was|were|be|been|being|has|have|had|will|would|can|could|should|may|might|must|their|its|his|her|our|your|my|this|these|those|every|each|all|any|some|no|not)$/i; // a word that needs what follows it: a cut never ends right after one
const W_ = (t, n, hard) => { // hard: never more than n words (no clause end after n, no word past it): a slide with a word budget // about n words, ending where a sentence or clause ends: whole sentences up to n words; a longer first sentence stops before its last clause word (, ; : that which so) within n words, with a full stop
  const out = []; let used = 0;
  for (const sent of String(t ?? '').trim().replace(/\s+/g, ' ').match(/(?:[^.!?]|[.!?](?!\s|$))+(?:[.!?]+(?=\s|$)|$)/g) || []) {
    const q = sent.trim(); const c = q.split(' ').length;
    if (out.length && used + c > n) break;
    if (!out.length && c > n) {
      const w = q.split(' '); let k = 0; const lo = Math.max(5, Math.ceil(n / 2));
      for (let i = lo; i <= Math.min(n, c - 1); i += 1) if (/[,;:]$/.test(w[i - 1]) || (/^(that|which|so)$/.test(w[i]) && !LEAN.test(w[i - 1]))) k = i;
      for (let i = n + 1; !k && !hard && i < c; i += 1) if (/[,;:]$/.test(w[i - 1])) k = i; // no clause end within n words: the first one after
      for (let i = lo; !k && !hard && i < Math.min(c, n + 2); i += 1) if (/^(that|which|so|and|before)$/.test(w[i]) && !LEAN.test(w[i - 1])) k = i;
      if (!k) { k = n; while (k > 1 && LEAN.test(w[k - 1])) k -= 1; } // no clause end at all: stop at n words, never right after a word that needs what follows
      out.push(w.slice(0, k).join(' ').replace(/[,;:.]$/, '')); break;
    }
    out.push(q); used += c;
  }
  return out.join(' ');
};
const SENT = /(?:[^.!?]|[.!?](?!\s|$))+(?:[.!?]+(?=\s|$)|$)/g; const CLAUSE = /^(that|which|who|by|so|before|after|when|while|because|and|but|without|within|across|during|on|in|from|for|with|to|at|into|through|via|using)$/i; const WHEN = /^(day|week|month|morning|evening|quarter|year|night|hour|shift|time)s?[,.;:]?$/i;
const clauses = (t) => {
  const sents = (String(t ?? '').trim().replace(/\s+/g, ' ').match(SENT) || []).map((q) => q.trim()); const out = new Set(); const w = (sents[0] || '').split(' ');
  for (let i = 3; i < w.length; i += 1) if ((/[,;:]$/.test(w[i - 1]) || CLAUSE.test(w[i]) || (/^(every|each)$/i.test(w[i]) && WHEN.test(w[i + 1] || ''))) && !LEAN.test(w[i - 1].replace(/[,;:]$/, ''))) out.add(w.slice(0, i).join(' ').replace(/[,;:]$/, ''));
  sents.forEach((_, i) => out.add(sents.slice(0, i + 1).join(' ')));
  return [...out].sort((a, b) => nWords(a) - nWords(b));
};
const clause = (t, n) => clauses(t).filter((q) => nWords(q) <= n).pop() ?? W_(t, n, true);
const same = (a, b) => String(a).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim() === String(b).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim();
const hero = (c) => fit(`#${c}`, [`#${C.hero_a}`, `#${mix(`#${C.hero_a}`, `#${C.hero_c}`, 0.3)}`]).slice(1); // DOC-03: text on the cover and closing ground reads at 4.5:1 on it, whichever design
const nWords = (t) => String(t ?? '').split(/\s+/).filter(Boolean).length;
// T-593-D6-01: THE slide word budget. A slide holds at most LIMIT words as the walk counts them (every text shape, the slide number included).
// within(room, items): room is LIMIT minus the words of every text shape that is fixed (numbers, titles, labels, footnotes, SLIDE_NUMBER); items are the texts that give way,
// [{ t, cap, min = 1, drop, words, entry, extra }]: the droppable items leave first (the last one first, '' is returned), then the longest of the rest shortens (down to min words),
// then the last entry (a list row: its title, kept whole, plus extra fixed words) goes whole (null is returned, at least one stays). No text is ever cut with an ellipsis. words: a title, at most cap words.
const LIMIT = 60; const SLIDE_NUMBER = 1;
const within = (room, items) => {
  const caps = items.map((i) => i.cap); const gone = items.map(() => false);
  const show = (i) => { const it = items[i]; if (gone[i]) return it.entry ? null : ''; if (it.words) return String(it.t ?? '').split(/\s+/).filter(Boolean).slice(0, caps[i]).join(' '); return W_(it.t, caps[i], caps[i] < it.cap); };
  const size = (i) => (gone[i] ? 0 : nWords(show(i)) + (items[i].extra || 0));
  const used = () => items.reduce((n, _, i) => n + size(i), 0);
  const last = (f) => items.map((_, i) => i).filter((i) => !gone[i] && f(items[i])).pop();
  while (used() > room) {
    const dr = last((it) => it.drop); if (dr !== undefined) { gone[dr] = true; continue; }
    let at = -1; items.forEach((it, i) => { if (!gone[i] && !it.entry && size(i) > (it.min ?? 1) && (at < 0 || size(i) > size(at))) at = i; });
    if (at >= 0) { caps[at] = Math.min(caps[at], size(at)) - 1; continue; }
    const en = last((it) => it.entry); if (en === undefined || items.filter((it, i) => it.entry && !gone[i]).length < 2) break;
    gone[en] = true;
  }
  return items.map((_, i) => show(i));
};
const INDEX_ROWS = 12; // _DOC_PPTX_INDEX_ROWS
const DECK_ALL = 15; // _DOC_TOP_LIMIT["deck_all"]: up to this many use cases, every one gets its slides
const ACCENTS = () => [C.teal, C.coral, C.gold, C.teal_mid, C.green, C.amber]; // read per call: the themed palette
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
    const themed = m.theme && m.theme.design !== 'original'; this.font = themed ? (m.theme.fonts?.body || m.theme.font).split(',')[0].replace(/['"]/g, '').trim() : FONT; this.ink = themed || m.theme?.mode === 'dark' ? C.ink : INK; this.themed = themed;
    this.pptx = new PptxGenJS();
    this.pptx.author = BRAND_NAME; this.pptx.company = BRAND_NAME; this.pptx.title = `${BRAND_NAME} use cases`;
    this.pptx.layout = 'LAYOUT_WIDE'; this.pptx.masterSlide.background = { color: C.page }; // the master carries the ground too
    this.pptx.defineSlideMaster({ title: 'INSPIRE_DECK', background: { color: C.page },
      objects: [{ rect: { x: 0, y: 7.05, w: W, h: 0.02, fill: { color: C.line } } },
        { image: { data: NOVA_URL, x: 0.5, y: 7.13, w: 0.24, h: 0.24 } },
        { text: { text: BRAND_NAME, options: { x: 0.8, y: 7.1, w: 5, h: 0.3, fontFace: this.font, fontSize: 12, color: this.ink, ...(runUrl(m.appUrl, m.sessionId) ? { hyperlink: { url: runUrl(m.appUrl, m.sessionId) } } : {}) } } }],
      slideNumber: { x: 12.3, y: 7.1, w: 0.55, h: 0.3, fontFace: this.font, fontSize: 12, color: this.ink } });
    if (m.rtl) this.pptx.rtlMode = true;
    this.slides = [];
  }
  mx(x, w) { return this.rtl ? W - x - w : x; }
  kicker(v) { return this.m.latinDisplay ? String(v ?? '').toUpperCase() : String(v ?? ''); }
  ltr(v) { return this.rtl ? `‎${v}‎` : String(v); }
  align(a = 'start') { return a === 'center' ? 'center' : (a === 'start') !== this.rtl ? 'left' : 'right'; }
  new(kind, title, { key = '', background = C.page, dark = false } = {}) {
    const s = this.pptx.addSlide({ masterName: 'INSPIRE_DECK' });
    s.background = { color: background };
    s.addShape('rect', { x: 0, y: 0, w: 0.01, h: 0.01, fill: { color: C.white, transparency: 100 }, line: { type: 'none' }, objectName: `slide:${kind}${key === '' ? '' : `:${key}`}` });
    if (dark) s.addShape('rect', { x: 0, y: 0, w: W, h: 7.5, fill: { color: C.hero_a }, line: { type: 'none' } });
    if (dark) s.addShape('rect', { x: 0, y: 3.75, w: W, h: 3.75, fill: { color: C.hero_c, transparency: 70 }, line: { type: 'none' } });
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
  text(s, x, y, w, h, paragraphs, { size = S.body, color = C.body, bold = false, italic = false, align = 'start', anchor = 'top', spacing = 4, name, fill = null, pad = 0.04, link = '' } = {}) {
    const paras = (Array.isArray(paragraphs) ? paragraphs : [paragraphs]).map((p) => (Array.isArray(p) ? p : [[p, {}]]));
    const runs = [];
    paras.forEach((p, i) => p.forEach(([t, o = {}], j) => runs.push({
      text: String(t ?? ''), options: { bold: o.bold ?? bold, italic: o.italic ?? italic, color: o.color || color, ...(link ? { hyperlink: { url: link } } : {}), ...(o.size ? { fontSize: o.size } : {}), ...(j === p.length - 1 && i < paras.length - 1 ? { breakLine: true } : {}) },
    })));
    s.addText(runs, { x: this.mx(x, w), y, w, h, fontSize: size, color, ...(this.themed ? { fontFace: this.font } : {}), align: this.align(align), valign: anchor, margin: pad, paraSpaceAfter: paras.length > 1 ? spacing : 0,
      ...(fill ? { shape: 'roundRect', rectRadius: 0.12, fill: { color: fill }, line: { type: 'none' } } : {}),
      ...(this.rtl ? { rtlMode: true } : {}), ...(name ? { objectName: name } : {}) });
  }
  wordmark(s, x, y, h, light) {
    s.addImage({ data: NOVA_URL, x: this.mx(x, h), y, w: h, h, objectName: 'brand:nova' });
    this.text(s, x + h + 0.12, y, 4.0, h, [[[BRAND_NAME, { color: light ? C.white : C.teal, bold: true }]]], { size: S.heading, anchor: 'middle', link: runUrl(this.m.appUrl, this.m.sessionId) });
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
      s.addText(icon, { shape: 'ellipse', x: this.mx(x, size), y, w: size, h: size, fill: { color: fill }, line: { type: 'none' }, fontSize: size >= 0.8 ? S.heading : S.body, color: C.on_teal, bold: true, align: 'center', valign: 'middle', margin: 0, ...(this.rtl ? { rtlMode: true } : {}) });
      return;
    }
    this.rect(s, x, y, size, size, fill, { oval: true });
    const g = size * 0.46;
    s.addShape(icon, { x: this.mx(x + (size - g) / 2, g), y: y + (size - g) / 2, w: g, h: g, fill: { color: C.on_teal }, line: { type: 'none' } });
  }
  lead(s, text, italic = false) {
    if (!text) return CT;
    this.text(s, 0.6, 1.3, 12.13, 0.4, text, { color: C.muted, italic });
    return 1.8;
  }
  tile(s, x, y, w, h, value, label, { fill = C.sand, valueSize = 24, name, color = C.teal, metric } = {}) {
    this.rect(s, x, y, w, h, fill, { radius: 0.12, name });
    this.text(s, x + 0.1, y + 0.04, w - 0.2, h * 0.56, String(value), { size: valueSize, color: metric ? METRIC_HEX[metric] : color, bold: true, align: 'center', anchor: 'middle' });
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
    const head = cols.map(([k, l]) => ({ text: l, options: { bold: true, color: C.on_teal, fill: { color: C.teal }, align: center(k) ? 'center' : this.align() } }));
    const rows = views.map((v, i) => cols.map(([k]) => {
      const flag = v.coverage ? `${v.coverage[0]} · ` : '';
      const base = { fill: { color: i % 2 ? C.sand3 : C.page }, align: center(k) ? 'center' : this.align() };
      if (k === 'quality') return { text: v.quality || T('doc_not_scored'), options: { ...base, bold: true, color: C.on_teal, fill: { color: qualityColor(v.quality) } } };
      const val = { rank: String(v.rank), id: v.id, title: `${flag}${v.title}`, domain: v.domain, inspire_score: this.ltr(v.metrics[1][2]) }[k];
      const style = { rank: [C.teal, true], id: [C.coral, true], title: [C.ink, false], domain: [C.body, false], inspire_score: [METRIC_HEX.score, true] }[k];
      return { text: val, options: { ...base, color: style[0], bold: style[1] } };
    }));
    const rowH = Math.max(0.3, Math.min(3.0, (bottom - y - 0.42) / Math.max(1, rows.length)));
    const titleW = (cols.find((c) => c[0] === 'title') || [0, 0, 5])[2];
    const longest = Math.max(0, ...views.map((v) => String(v.title).length));
    const fontSize = rowH >= 0.38 && longest * 0.125 < titleW - 0.2 ? 16 : S.body;
    s.addTable([head, ...rows], { x: 0.6, y, w: 12.13, colW: cols.map((c) => c[2]), h: 0.42 + rowH * rows.length, rowH: [0.42, ...rows.map(() => rowH)], fontSize, valign: 'middle',
      border: { type: 'none' }, margin: 0.05, ...(this.themed ? { fontFace: this.font } : {}), ...(this.rtl ? { rtlMode: true } : {}) });
  }
}

function cover(d, m) {
  const T = m.T;
  const s = d.new('cover', T('pptx_main_title'), { dark: true });
  for (const [x, y, size, alpha] of [[8.9, 0.25, 4.2, 0.08], [10.3, 0.45, 2.7, 0.1], [8.2, 3.6, 2.3, 0.07], [10.7, 4.6, 2.5, 0.08]]) d.rect(s, x, y, size, size, C.white, { oval: true, alpha });
  d.rect(s, 11.05, 1.25, 0.62, 0.62, C.gold, { oval: true, alpha: 0.9 });
  d.wordmark(s, 0.75, 0.45, 0.42, true);
  if (m.logo?.dataUrl) s.addImage({ data: m.logo.dataUrl, x: 10.9, y: 0.4, w: 1.9, h: 0.8, sizing: { type: 'contain', w: 1.9, h: 0.8 }, objectName: 'cover:logo' }); // C28 (REQ-572)
  d.text(s, 0.75, 1.12, 8.6, 0.32, d.kicker(`${T('doc_catalog_kicker')} · ${d.ltr(m.date)}`), { color: hero(C.mint2), bold: true });
  d.text(s, 0.75, 1.5, 8.3, 1.75, T('pptx_main_title'), { size: S.hero, color: C.white, bold: true });
  d.text(s, 0.75, 3.35, 8.3, 0.34, T('doc_prepared_for'), { size: S.lead, color: hero(C.mint2) });
  d.text(s, 0.75, 3.67, 8.3, 0.72, m.businessName, { size: S.display, color: hero(C.gold), bold: true });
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
    d.text(s, x + 0.2, 5.9, 2.25, 0.5, label, { color: hero(C.mint2), bold: true });
  });
  d.text(s, 0.75, 6.75, 11.8, 0.32, m.generatedBy, { color: hero(C.mint2) });
}

function contents(d, m) {
  const s = d.new('contents', m.T('doc_contents'));
  d.header(s, m.T('doc_contents'));
  const T = m.T; const outline = agentOutline(m);
  const subs = outline.reduce((n, o) => n + nWords(o[1]) + nWords(o[2]), nWords(m.T('doc_contents')) + 1) <= 60; // whole titles; the subtitles only when every one fits the 60-word slide
  const rows = Math.ceil(outline.length / 3); const tw = (12.13 - 0.3) / 3 - 1.15; const th = (CB - CT - 0.15 * (rows - 1)) / rows - 0.2;
  const size = Math.min(...outline.map((o) => pick(o[1], tw, subs ? th * 0.5 : th, [20, 18, 16, 14])));
  d.grid([0.6, CT, 12.13, CB - CT], outline.length, 3, 0.15, (i, x, y, w, h) => { // 3 columns: 12 entries fit 4 rows
    const [, title, subtitle] = outline[i];
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.badge(s, x + 0.2, y + (h - 0.7) / 2, 0.7, ACCENTS()[i % ACCENTS().length], ICONS[i % ICONS.length]);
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
  // REQ-820: the summary is one slide: the five paragraphs lose statements, then whole sentences, then type size until they fit the box (nothing under 14 pt).
  const lead = m.executive.slice(0, Math.max(0, m.executive.length - (m.summary?.length || 2)));
  const [bx, by, bw, bh] = [0.95, CT + 0.2, 7.75, CB - CT - 0.4]; const gap = 10; const pad = 0.04;
  const heightPt = (ps, z, ns) => [...ns, ...ps].reduce((a, p) => a + wrapLines(p, z, (bw - 2 * pad) * 72 / 1.12, { bold: true }) * z * 1.22 + gap, 0); // every line at the bold width, as a word wrap
  // REQ-593 D4-D6: a slide holds at most 60 words, so the slide shows the short form of the five paragraphs in what the title, the tiles and the page number leave; the notices (the quality-bar line) take only what the paragraphs leave, else they go to the notes.
  const fit = (ns) => fitExecSummary(m, execShown(m, lead.length), { words: Math.max(1, LIMIT - nWords([T('pdf_exec_summary'), ...ns, ...m.headline.flatMap((h) => h.slice(0, 2))].join(' ')) - SLIDE_NUMBER), sizes: [22, 20, 18, 16, S.body], room: (bh - 2 * pad) * 72, measure: (ps, z) => heightPt(ps, z, ns) });
  const bare = fit([]); const notices = nWords(lead.join(' ')) + nWords(bare.paras.join(' ')) + nWords([T('pdf_exec_summary'), ...m.headline.flatMap((h) => h.slice(0, 2))].join(' ')) + SLIDE_NUMBER <= LIMIT ? lead : [];
  const { paras, size } = notices.length ? fit(notices) : bare;
  const runs = [...notices, ...paras].map((p) => { const l = EXEC_LABEL.exec(p)?.[0]; return l ? [[l, { bold: true, color: C.ink }], [p.slice(l.length), {}]] : [[p, {}]]; });
  d.text(s, bx, by, bw, bh, runs, { size, spacing: gap, name: 'summary:text' });
  const all = execShown(m, lead.length); if (notices.length < lead.length || paras.length < all.length) s.addNotes([...lead.slice(notices.length), ...all].join('\n')); // a notice or paragraph the 60-word slide had no room for stays in the notes
  d.grid([9.2, CT, 3.53, CB - CT], m.headline.length, 1, 0.15, (i, x, y, w, h) => d.tile(s, x, y, w, h, m.headline[i][0], m.headline[i][1], { valueSize: 32, metric: m.headline[i][2] }));
}

// REQ-667: the purpose is its own section after the summary, as in the PDF (English always; another language when the translation came back).
function purpose(d, m) {
  const T = m.T;
  const paras = purposeParas(m).map((p, i) => storyPick(m.story, `purpose|${i}`, p));
  if (m.language !== 'English' && !purposeParas(m).some((_, i) => m.story?.[`story|purpose|${i}`])) return;
  const s = d.new('purpose', T('doc_purpose_title'));
  d.header(s, T('doc_purpose_title'));
  d.rect(s, 0.6, CT, 12.13, CB - CT, C.sand, { radius: 0.14 });
  d.rect(s, 0.6, CT, 0.1, CB - CT, C.teal);
  d.text(s, 0.95, CT + 0.2, 11.5, CB - CT - 0.4, paras.slice(0, 2).map((p, i) => W_(p, i ? 20 : 30)), { size: 20, spacing: 10 });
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
    d.badge(s, x + 0.3, y + 0.3, 0.9, ACCENTS()[i], ICONS[i + 4]);
    d.text(s, x + 1.4, y + 0.3, w - 1.6, 0.9, W_(cards[i][0], 8), { size: 20, color: C.ink, bold: true, anchor: 'middle' });
    d.text(s, x + 0.3, y + 1.4, w - 0.6, h - 1.6, W_(cards[i][1], 14), { size: 18 });
  });
}

// REQ-1537: the portfolio slide is the use case diagram (the priority graph, priority against feasibility, every circle labelled with the UC part of its id),
// the picture 12.9 x 6.25 in of the 13.33 x 7.5 slide (over 80%). The per-domain counts and the quality distribution are in the speaker notes (and the PDF).
function portfolio(d, m) {
  const T = m.T;
  const s = d.new('portfolio', T('doc_portfolio_glance'));
  d.text(s, 0.6, 0.08, 12.13, 0.5, T('doc_portfolio_glance'), { size: S.heading, color: C.ink, bold: true, anchor: 'middle' });
  d.rect(s, 0.6, 0.62, 0.6, 0.05, C.gold); // the header's gold accent, as on every other slide
  s.addImage({ data: `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(portfolioChartSvg('matrix', m.ranked, { w: 1290, h: 625 }))))}`, x: 0.215, y: 0.75, w: 12.9, h: 6.25, objectName: 'overview:priority_graph' });
  s.addNotes([T('doc_per_domain'), ...m.domains.map((x) => `${x.name}: ${x.useCases.length}`), T('doc_quality_distribution'), ...m.qualityRows.map(([, n, name]) => `${name}: ${n}`)].join('\n'));
}

function topIndex(d, m, deckCount) {
  const T = m.T;
  const s = d.new('top_index', T('doc_top_use_cases'));
  d.header(s, T('doc_top_use_cases'));
  const note = m.total > deckCount ? T('doc_deck_scope', { count: deckCount, total: m.total }) : T('doc_deck_scope_all', { total: m.total });
  d.indexTable(s, m.ranked.slice(0, INDEX_ROWS), d.lead(s, note, true));
}

// REQ-AUD-01: past 20 use cases the deck's first section is the value shortlist (the index slides still list every use case).
function shortlistSlides(d, m) {
  if (!m.shortlist.length) return;
  const T = m.T; const title = T('doc_shortlist_title', { count: m.shortlist.length, total: m.total });
  for (let p = 0; p < m.shortlist.length; p += INDEX_ROWS) {
    const s = d.new('shortlist', title, p ? { key: p / INDEX_ROWS + 1 } : {});
    d.header(s, title);
    d.indexTable(s, m.shortlist.slice(p, p + INDEX_ROWS), d.lead(s, m.shortlistNote, true));
  }
}

function domainSlide(d, m, dom) {
  const T = m.T;
  const number = String(dom.index).padStart(2, '0');
  const s = d.new('domain', dom.name, { key: dom.index });
  d.rect(s, 0.6, 0.4, 12.13, 1.7, C.hero_a, { radius: 0.14 });
  d.text(s, 0.85, 0.55, 1.8, 1.4, number, { size: S.numeral, color: C.mint2, bold: true, anchor: 'middle' });
  const stats = dom.stats.slice(0, 3); const top = dom.top.slice(0, 3);
  const fixed = nWords(number) + nWords(T('doc_top_opportunities')) + SLIDE_NUMBER + stats.reduce((n, q) => n + nWords(q[0]), 0);
  const [dname, ...rest] = within(LIMIT - fixed, [{ t: dom.name, cap: 5 }, ...stats.map((q) => ({ t: q[1], cap: 5 })), { t: dom.overview, cap: 18, drop: true }, ...top.map((q) => ({ t: q.title, cap: 6, words: true, entry: true, extra: nWords(String(q.rank)) + nWords(d.ltr(q.metrics[1][2])) }))]);
  const [labels, overview, allTitles] = [rest.slice(0, stats.length), rest[stats.length], rest.slice(stats.length + 1)];
  const kept = top.filter((_, i) => allTitles[i] !== null); const titles = allTitles.filter((t) => t !== null);
  if (kept.length < top.length) s.addNotes(top.map((q) => q.title).join('\n')); // an opportunity the 60-word slide had no room for stays in the notes
  d.text(s, 2.7, 0.55, 4.0, 1.4, dname, { size: S.title, color: C.white, bold: true, anchor: 'middle' });
  d.grid([6.9, 0.65, 5.63, 1.1], stats.length, 3, 0.15, (i, x, y, w, h) => d.tile(s, x, y, w, h, stats[i][0], labels[i], { fill: C.page, metric: stats[i][2] }));
  d.rect(s, 0.6, 2.3, 12.13, 1.3, C.sand, { radius: 0.14 });
  d.badge(s, 0.85, 2.3 + 0.25, 0.85, C.teal, 'gear6');
  d.text(s, 1.95, 2.35, 10.6, 1.25, overview, { size: 18, anchor: 'middle' });
  d.text(s, 0.6, 3.68, 12.13, 0.34, T('doc_top_opportunities'), { size: S.heading, color: C.ink, bold: true });
  d.grid([0.6, 4.1, 12.13, CB - 4.1], kept.length, Math.max(1, kept.length), 0.2, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.page, { radius: 0.14, line: [C.line, 1] });
    d.rect(s, x, y, w, 0.1, ACCENTS()[i % ACCENTS().length]);
    const one = kept.length === 1; // one opportunity: badge, title and score side by side across the width
    d.badge(s, x + 0.3, one ? y + (h - 0.8) / 2 : y + 0.35, 0.8, ACCENTS()[i % ACCENTS().length], String(kept[i].rank));
    if (one) d.text(s, x + 1.4, y + 0.2, w - 4.4, h - 0.3, titles[i], { size: S.display, color: C.ink, bold: true, anchor: 'middle' });
    else d.text(s, x + 0.3, y + 1.3, w - 0.6, h - 2.2, titles[i], { size: 18, color: C.ink, bold: true });
    d.text(s, one ? x + w - 3.0 : x + 0.3, one ? y + 0.2 : y + h - 0.8, one ? 2.7 : w - 0.6, one ? h - 0.3 : 0.6, d.ltr(kept[i].metrics[1][2]), { size: S.display, color: METRIC_HEX.score, bold: true, anchor: 'middle', align: one ? 'end' : 'start' });
  });
}

const CM = 0.5; const CW = W - 2 * CM; // use case slides: 0.5 in margins
// The use case slide header: rank badge, domain kicker and the title led by the UC id; the ribbons and the notebook button in one row under it.
const ucPills = (d, v) => [[v.meetsBar, C.green, C.on_teal], [v.star && v.star.split(' \u00B7 ')[0].replace(/^\u2605\s*/, ''), C.gold, C.gold_ink], [v.coverage?.[0] === d.m.T('doc_fallback_pick') && v.value.amount === null ? '' : v.coverage?.[0], C.coral, C.on_teal], [v.notebook && d.m.T('doc_open_notebook'), C.teal, C.on_teal]].filter((q) => q[0]);
function ucHead(d, s, v, pills, chips) {
  d.badge(s, CM, 0.3, 0.8, { elite: C.gold, coverage: C.coral }[v.kind] || C.teal, String(v.rank));
  d.text(s, 1.55, 0.06, W - CM - 1.55, 0.3, d.kicker(v.domain), { color: C.coral, bold: true, anchor: 'middle' });
  d.text(s, 1.55, 0.36, W - CM - 1.55, 0.55, d.ltr(`${v.id} · ${W_(v.title, 10)}`), { size: W_(v.title, 10).length > 60 ? 18 : 24, color: C.ink, bold: true, anchor: 'middle', link: useCaseUrl(d.m.appUrl, d.m.sessionId, v.id) });
  let cx = W - CM; for (const t of [...chips].reverse()) { cx -= chipW(t); d.chip(s, cx, 0.95, chipW(t), t, C.ink, C.on_teal); cx -= 0.1; }
  const fit = Math.min(1, (cx - 1.55 - 0.1 * pills.length) / Math.max(1, pills.reduce((n, q) => n + chipW(q[0]), 0))); let x = 1.55;
  for (const [label, fill, color] of pills) { const w = chipW(label) * fit; d.chip(s, x, 0.95, w, label, fill, color); x += w + 0.1; }
}

// REQ-593g (STORY A, FIELDS A): one slide per use case with the PDF page's fields: the scores, the ribbons, Problem/Opportunity, Solution, Benefits, the facts,
// the value story, and for a valued use case the value box, the Value by year chart and the projection (Year 1-3 by Low, Likely, High).
function useCaseSlide(d, m, v) {
  const T = m.T; const val = v.value; const valued = val.amount !== null;
  const s = d.new(m.layout === 'standard' ? 'uc_card' : 'uc_info', `${v.id} · ${v.title}`, { key: v.id });
  // DOC-02 (T-593-D6): the short card; the facts, the long value texts, the estimate note and the projection table are in the speaker notes.
  const part = (k) => v.narrative.find((n) => n[0] === k)?.[2];
  const parts = [[T('info_why'), part('statement'), C.coral, 'lightningBolt'], [T('info_what'), part('solution'), C.teal, 'gear6'], [T('info_benefit'), part('business_value'), C.green, 'upArrow']];
  const LW = 6.3; const RX = CM + LW + 0.25; const RW = W - CM - RX; const Y0 = 1.6; const ph = (CB - Y0) / 3;
  // T-593-D6 / A1c-01 / D-C179-2: the slide holds at most 60 words. First the scores, the value panel and each part's shortest whole clause, then the value drivers,
  // the "Open in" link, the ribbons and the notebook button, then longer whole clauses; what gives way is in the notes. A part never ends on a cut word.
  const run = (label, text) => [[`${label}: `, { bold: true, color: C.teal_dark }], [text, {}]];
  const mk = (f, g = 3) => !valued ? [] : [run(T('value_story'), g > 2 ? clause(val.story || val.note, 7) : ''), run(T('value_how'), val.factors.slice(0, f).map((f) => `${f.name} ${d.ltr(`${f.share}%`)}`).join(', ')), run(T('value_basis'), g > 1 ? W_(String(val.basis).split(' · ')[0], 3, true) : '')].filter((r) => r[1][0]);
  let lines = mk(3); const open = useCaseUrl(m.appUrl, m.sessionId, v.id); let showOpen = false; let taken = 0;
  const chips = ['inspire_score', 'feasibility_score'].map((key) => v.metrics.find((q) => q[0] === key)).filter(Boolean).map(([key, , t]) => `${key === 'inspire_score' ? BRAND_NAME : T('feasibility_score')} ${String(t).split(' ')[0]}`);
  const opts = parts.map(([, t]) => clauses(t));
  const kept = opts[2].filter((q) => !opts[1].some((o) => same(o, q)));
  const kr = (key) => v.valueFacts.find((q) => q[0] === key)?.[2]?.[0];
  opts[2] = kept.length && !same(parts[2][1], parts[1][1]) ? kept : clauses(kr('expected_key_results') || kr('kpis') || opts[2][0]);
  const pick = [0, 0, 0]; const shown = (i) => opts[i][pick[i]] ?? '';
  const left = () => 60 - 2 - (showOpen ? nWords(`Open in ${BRAND_NAME}`) : 0) - taken - lines.flat().reduce((c, [t]) => c + nWords(t), 0) - nWords(d.kicker(v.domain)) - nWords(`${v.id} · ${W_(v.title, 10)}`) - nWords(T('value_at_stake')) - nWords(val.text) - (valued ? val.projection.length : 0) - chips.reduce((n, t) => n + nWords(t), 0) - parts.reduce((n, [l], i) => n + nWords(l) + nWords(shown(i)), 0);
  let f = 3; while (f > 0 && left() < 0) { f -= 1; lines = mk(f); }
  for (let g = 2; g >= 0 && left() < 0; g -= 1) lines = mk(0, g);
  while (left() < 0) { const i = [0, 1, 2].reduce((a, b) => (nWords(shown(b)) > nWords(shown(a)) ? b : a)); if (nWords(shown(i)) < 2) break; opts[i] = [clause(shown(i), nWords(shown(i)) - 1)]; pick[i] = 0; }
  showOpen = Boolean(open) && left() >= nWords(`Open in ${BRAND_NAME}`);
  const dropped = []; const pills = ucPills(d, v).filter((q) => { if (nWords(q[0]) > left()) { dropped.push(q[0]); return false; } taken += nWords(q[0]); return true; });
  for (let grew = true; grew;) { grew = false; for (let i = 0; i < 3; i += 1) { if (pick[i] + 1 >= opts[i].length) continue; pick[i] += 1; if (left() < 0) pick[i] -= 1; else grew = true; } }
  ucHead(d, s, v, pills, chips);
  const TW = LW - 0.8; const TH = ph - 0.05; const PAD = 0.04;
  const partH = (label, text, z) => [[label, Math.min(20, z)], [text, z]].reduce((a, [t, q]) => a + wrapLines(t, q, (TW - 2 * PAD) * 72 / 1.12, { bold: true }) * q * 1.22, 2) / 72 + 2 * PAD;
  const z = [22, 20, 18, 16, 14].find((q) => parts.every(([label], i) => partH(label, shown(i), q) <= TH)) || 14;
  parts.forEach(([label, text, color, icon], i) => {
    const y = Y0 + i * ph;
    d.badge(s, CM, y + 0.05, 0.6, color, icon);
    d.text(s, CM + 0.8, y, TW, TH, [[[label, { bold: true, color, size: Math.min(20, z) }]], [[shown(i), { size: z }]]], { spacing: 2, color: C.ink, pad: PAD, name: `uc-part:${i}` });
  });
  const BY = Y0; const proj = valued && Math.max(0, ...val.projection.map((q) => q.n)) > 0 ? val.projection : []; const HH = valued ? 1.5 : CB - BY; const SH = proj.length ? 1.5 : CB - BY - HH - 0.1; // the story panel grows to the room the chart leaves
  d.rect(s, RX, BY, RW, HH, valued ? C.ice : C.sand, { radius: 0.12 });
  d.badge(s, RX + 0.15, BY + 0.08, 0.5, C.gold, 'diamond');
  d.text(s, RX + 0.8, BY + 0.05, RW - 0.95, 0.55, d.kicker(T('value_at_stake')), { color: C.teal_dark, bold: true, anchor: 'middle' });
  d.text(s, RX + 0.15, BY + 0.65, RW - 0.3, valued ? 0.8 : HH - 0.75, val.text, { size: valued ? 40 : 20, color: valued ? METRIC_HEX.value : C.teal, bold: true, anchor: 'middle', name: `story-hero:${val.amount}` });
  if (!valued) return notes(s, T, v, dropped);
  const SY = BY + HH + 0.1; d.rect(s, RX, SY, RW, SH, C.ice);
  if (lines.length) d.text(s, RX + 0.15, SY + 0.05, RW - 0.3, SH - 0.1, lines, { color: C.ink, spacing: 3 });
  const cy = SY + SH + 0.15; const BH = CB - cy - (showOpen ? 0.3 : 0); // the "Open in" link sits under the chart, not over its labels
  if (proj.length) {
    const cx = RX; const cw = RW;
    d.rect(s, cx, cy, cw, BH, C.page, { radius: 0.12, line: [C.line, 1] });
    const nums = proj.map((q) => q.n); const peak = Math.max(1, ...nums);
    const div = peak >= 1e9 ? 1e9 : peak >= 1e6 ? 1e6 : peak >= 1e3 ? 1e3 : 1;
    const cur = /^[^\d]*/.exec(String(proj[0].likely))[0].trim(); const unit = { 1e3: 'K', 1e6: 'M', 1e9: 'B', 1: '' }[div];
    const labels = proj.map((q) => T('value_year_n', { n: q.year })); const values = nums.map((n) => Math.round((n / div) * 100) / 100);
    s.addChart(d.pptx.charts.BAR, [{ name: T('value_likely'), labels: d.rtl ? [...labels].reverse() : labels, values: d.rtl ? [...values].reverse() : values }], {
      x: d.mx(cx + 0.1, cw - 0.2), y: cy + 0.1, w: cw - 0.2, h: BH - 0.15, barDir: 'col', barGapWidthPct: 25, layout: { x: 0.03, y: 0.02, w: 0.94, h: 0.78 }, valAxisMinVal: 0, valAxisMaxVal: Math.max(...values) * 1.4, chartColors: [C.teal], showLegend: false,
      catAxisLabelFontSize: S.body, catAxisLabelColor: C.body, valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
      showValue: false, dataLabelFontSize: S.body, dataLabelFontBold: true, dataLabelColor: C.ink, dataLabelFormatCode: `${cur ? `"${cur}"` : ''}${values.every(Number.isInteger) ? '0' : '0.0'}${unit ? `"${unit}"` : ''}`, dataLabelPosition: 'outEnd' });
    // RC2-W4-05: the bar labels are text boxes sized from their text, so a label never wraps ("$130.\n7K"); the plot area is fixed, so each bar's place is known.
    const fx = cx + 0.1; const fw = cw - 0.2; const fh = BH - 0.15; const top = Math.max(...values) * 1.4;
    (d.rtl ? [...proj].reverse() : proj).forEach((q, i) => {
      const lw = String(q.likely).length * 0.14 + 0.1; const bx = fx + fw * (0.03 + (0.94 * (i + 0.5)) / proj.length);
      d.text(s, bx - lw / 2, cy + 0.1 + fh * (0.02 + 0.78 * (1 - values[d.rtl ? proj.length - 1 - i : i] / top)) - 0.34, lw, 0.32, d.ltr(q.likely), { bold: true, color: C.ink, align: 'center', anchor: 'bottom', pad: 0, name: `bar-label:${q.likely}` });
    });
  }
  if (showOpen) d.text(s, 9.3, 6.72, 3.43, 0.3, `Open in ${BRAND_NAME}`, { size: 12, color: C.teal_dark, bold: true, align: 'end', link: open });
  notes(s, T, v, dropped);
}

// The speaker notes carry the whole card.
function notes(s, T, v, extra = []) {
  const LABEL = { statement: T('info_why'), solution: T('info_what'), business_value: T('info_benefit') }; const val = v.value;
  const proj = (val.projection || []).map((q) => `${T('value_year_n', { n: q.year })}: ${T('value_low')} ${q.low}, ${T('value_likely')} ${q.likely}, ${T('value_high')} ${q.high}`);
  s.addNotes([`${v.id} ${v.title}`, ...v.narrative.map(([k, l, t]) => `${LABEL[k] || l}: ${t}`), ...v.metrics.map(([, l, t]) => `${l}: ${t}`), ...v.facts.map(([, l, t]) => `${l}: ${t}`),
    ...v.valueFacts.map(([, l, items]) => `${l}: ${items.join('; ')}`), `${T('value_at_stake')}: ${val.text}`, ...extra,
    ...(val.amount !== null ? [`${T('value_story')}: ${val.story || val.note}`, `${T('value_basis')}: ${val.basis}`, ...(val.note ? [`${T('value_note')}: ${val.note}`] : []),
      ...(val.factors.length ? [`${T('value_how')}: ${val.factors.map((f) => `${f.name} ${f.share}%`).join(' · ')}`] : []), ...proj] : [])].join('\n'));
}

// The value slide, after the last domain and before the index: the total, the value per domain and the top use cases.
function valueSlide(d, m) {
  const T = m.T; const v = m.value;
  const s = d.new('value', T('value_title'));
  d.header(s, T('value_title'));
  const tiles = [[v.total.text, T('value_total'), `value-total:${v.total.amount}`], [`${v.nWith}/${m.total}`, T('value_with')]];
  const shown = v.byDomain.slice(0, 4); const best = [...v.top.slice(0, v.without.length ? 3 : 4).map((u) => [u, true]), ...v.without.slice(0, 1).map((u) => [u, false])];
  const consultant = v.consultant ? `${v.consultant.title}: ${v.consultant.hours} hours, ${v.consultant.text}. ${v.consultant.rate}` : '';
  const fixed = nWords(T('value_title')) + tiles.reduce((n, q) => n + nWords(q[0]), 0) + nWords(VALUE_BRIEF) + SLIDE_NUMBER + nWords(consultant) + shown.reduce((n, x) => n + nWords(x.text), 0); // REQ-594 L7: the effort saved line stays on the slide; the list rows give way first
  const fit = (ranks) => within(LIMIT - fixed, [{ t: tiles[0][1], cap: 5 }, { t: tiles[1][1], cap: 5 }, ...shown.map((x) => ({ t: x.name, cap: 2 })), ...best.map(([u, ok]) => ({ t: u.title, cap: 4, words: true, entry: true, extra: nWords(u.value.text) + (ok && ranks ? nWords(String(u.rank)) : 0) }))]);
  let ranks = true; let [l0, l1, ...rows] = fit(true);
  if (rows.includes(null)) { ranks = false; [l0, l1, ...rows] = fit(false); } // a row that does not fit with its rank number shows the order by a star badge, so no row goes
  const labels = [l0, l1]; const names = rows.slice(0, shown.length); const bnames = rows.slice(shown.length).filter((t) => t !== null);
  const rest = rows.slice(shown.length).map((t, i) => (t === null ? best[i][0].title : null)).filter(Boolean); const bestShown = best.filter((_, i) => rows[shown.length + i] !== null);
  d.grid([0.6, CT, 12.13, 1.3], 2, 2, 0.2, (i, x, y, w, h) => d.tile(s, x, y, w, h, tiles[i][0], labels[i], { valueSize: 32, name: tiles[i][2], ...(i === 0 ? { color: METRIC_HEX.value } : {}) }));
  d.text(s, 0.6, CT + 1.3, 12.13, 0.3, VALUE_BRIEF, { size: 12, color: C.muted, name: 'value-brief' });
  s.addNotes([T('value_caveats'), ...rest].join('\n')); // REQ-594m: the three disclaimers behind the headline total (the slide itself stays within its 60 words)
  const y0 = CT + 1.65; const h = CB - y0 - (consultant ? 0.6 : 0);
  if (consultant) d.text(s, 0.6, CB - 0.55, 12.13, 0.55, consultant, { size: 12, color: METRIC_HEX.saved, anchor: 'middle' });
  d.rect(s, 0.6, y0, 5.965, h, C.page, { radius: 0.14, line: [C.line, 1] });
  const peak = Math.max(1, ...shown.map((x) => x.amount)); const step = (h - 0.7) / Math.max(1, shown.length);
  shown.forEach((dom, i) => {
    const y = y0 + 0.6 + i * step;
    d.text(s, 0.85, y, 1.7, step, names[i], { size: 14, color: C.ink, anchor: 'middle', name: `value-domain:${dom.amount}` });
    d.rect(s, 2.6, y + step / 2 - 0.1, 2.2, 0.2, C.sand2, { radius: 0.1 });
    if (dom.amount) d.rect(s, 2.6, y + step / 2 - 0.1, Math.max(0.06, (2.2 * dom.amount) / peak), 0.2, METRIC_HEX.value, { radius: 0.1 });
    d.text(s, 4.85, y, 1.45, step, dom.text, { size: 16, color: METRIC_HEX.value, bold: true, anchor: 'middle', align: 'end' });
  });
  d.rect(s, 6.765, y0, 5.965, h, C.sand, { radius: 0.14 });
  const bstep = (h - 0.7) / Math.max(1, bestShown.length);
  bestShown.forEach(([u, valued], i) => {
    const y = y0 + 0.6 + i * bstep;
    d.badge(s, 6.95, y + (bstep - 0.5) / 2, 0.5, valued ? ACCENTS()[i % ACCENTS().length] : C.grey, valued ? (ranks ? String(u.rank) : 'star5') : 'cloud');
    d.text(s, 7.6, y, valued ? 3.3 : 2.5, bstep, bnames[i], { size: 14, color: C.ink, anchor: 'middle' });
    d.text(s, valued ? 10.9 : 10.1, y, valued ? 1.6 : 2.4, bstep, u.value.text, { size: valued ? 16 : 14, color: valued ? METRIC_HEX.value : C.muted, bold: valued, anchor: 'middle', align: 'end' });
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
    d.rect(s, x, y, w, 0.1, ACCENTS()[i % ACCENTS().length]);
    d.badge(s, x + (w - 0.8) / 2, y + 0.35, 0.8, ACCENTS()[i % ACCENTS().length], String(i + 1));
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
    d.badge(s, x + 0.25, y + 0.25, 0.6, ACCENTS()[i % ACCENTS().length], String(i + 1));
    d.text(s, x + 1.0, y + 0.2, w - 1.2, 0.7, W_(terms[i][0], 3), { size: S.heading, color: C.teal, bold: true, anchor: 'middle' });
    d.text(s, x + 0.25, y + 1.05, w - 0.5, h - 1.2, W_(terms[i][1], 14), { size: 16 });
  });
}


function roadmap(d, m) {
  const T = m.T;
  const s = d.new('roadmap', T('doc_roadmap'));
  d.header(s, T('doc_roadmap'));
  const steps = m.roadmap; const gap = 0.383;
  d.grid([0.6, CT, 12.13, 2.3], steps.length, steps.length, gap, (i, x, y, w, h) => {
    const accent = ACCENTS()[i % 5];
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

// DOC-02 (T-593-F-02, T-593-D6): ONE disclaimer slide of at most 60 words. The value sentence comes first, then the figures line, then the other lines while they fit whole; the speaker notes carry every line.
function disclaimerSlide(d, m) {
  const V = m.T('value_disclaimer'); let room = 58 - nWords(m.disclaimerTitle);
  const F = m.T('doc_disclaimer_figures');
  const items = [V, F, ...m.disclaimer.filter((x) => x !== V && x !== F)].filter((t) => { if (nWords(t) > room) return false; room -= nWords(t); return true; });
  const s = d.new('disclaimer', m.disclaimerTitle);
  d.header(s, m.disclaimerTitle);
  d.grid([0.6, CT, 12.13, CB - CT], items.length, 1, 0.15, (i, x, y, w, h) => {
    d.rect(s, x, y, w, h, C.sand, { radius: 0.12 });
    d.rect(s, x, y, 0.09, h, ACCENTS()[i % ACCENTS().length]);
    d.badge(s, x + 0.3, y + (h - 0.6) / 2, 0.6, ACCENTS()[i % ACCENTS().length], 'diamond');
    d.text(s, x + 1.15, y, w - 1.4, h, items[i], { size: 18, color: C.body2, anchor: 'middle' });
  });
  s.addNotes(m.disclaimer.join('\n'));
}

function closing(d, m) {
  const T = m.T;
  const s = d.new('closing', T('doc_closing_title'), { dark: true });
  for (const [x, y, size, alpha] of [[0.15, 3.9, 3.4, 0.08], [0.9, 4.75, 2.6, 0.08], [10.0, 0.15, 3.1, 0.07]]) d.rect(s, x, y, size, size, C.white, { oval: true, alpha });
  d.text(s, 1.5, 1.6, 10.33, 0.34, d.kicker(T('doc_next_steps')), { color: hero(C.mint2), bold: true, align: 'center' });
  d.text(s, 1.5, 2.05, 10.33, 1.2, T('doc_closing_title'), { size: S.hero, color: C.white, bold: true, align: 'center' });
  d.text(s, 1.5, 3.3, 10.33, 0.7, m.businessName, { size: S.title, color: hero(C.gold), bold: true, align: 'center' });
  d.text(s, 1.5, 4.15, 10.33, 0.4, m.closingSummary, { size: S.lead, color: hero(C.mint), align: 'center' });
  d.wordmark(s, 5.3, 4.95, 0.42, true);
}

// The At a glance slide, as the PDF's last page: Problem/Opportunity, Solution, Benefits, Value, each with its portfolio number and one line.
function infographicSlide(d, m) {
  const T = m.T; const top = m.top || [];
  const title = T('info_title');
  const s = d.new('infographic', title);
  d.header(s, title);
  const line = (u, k, n) => clause(u?.narrative?.find((e) => e[0] === k)?.[2] || '', n);
  const purpose = purposeParas(m).map((p, i) => storyPick(m.story, `purpose|${i}`, p))[0] || m.executive[0] || '';
  const hl = m.headline; const hasValue = m.value.total.amount > 0;
  const boxes = [
    ['info_why', 'lightningBolt', C.coral, hl[3], clause(purpose, 7), 'score'],
    ['info_what', 'gear6', C.teal, hl[0], line(top[0], 'solution', 7)],
    ['info_benefit', 'upArrow', C.green, hl[2], line(top[0], 'business_value', 7)],
    ['info_value', 'diamond', C.gold, [hasValue ? m.value.total.text : T('info_not_calc'), T('value_total')], T('info_value_n', { with: m.value.nWith, total: m.total }), hasValue ? 'value' : ''],
  ];
  d.grid([0.6, CT, 12.13, CB - CT], 4, 2, 0.25, (i, x, y, w, h) => {
    const [key, icon, color, [num, lab], text, mt] = boxes[i];
    d.rect(s, x, y, w, h, C.sand, { radius: 0.14 });
    d.badge(s, x + 0.25, y + 0.2, 0.6, color, icon);
    d.text(s, x + 1.0, y + 0.2, w - 1.2, 0.6, T(key), { size: S.heading, color, bold: true, anchor: 'middle' });
    d.text(s, x + 0.25, y + 0.9, w - 0.5, 0.55, String(num), { size: S.display, color: mt ? METRIC_HEX[mt] : C.teal, bold: true, anchor: 'middle', name: `infographic:${key}` });
    d.text(s, x + 0.25, y + 1.45, w - 0.5, 0.35, lab, { color: C.muted });
    d.text(s, x + 0.25, y + 1.85, w - 0.5, h - 1.95, text, { color: C.ink });
  });
}

// _build_presentation_deck: the slide order of the agent deck, plus the value slide after the domains.

export const buildAgentDeck = (m) => withDocTheme(m.theme, () => withDocLanguage(m.language, () => buildDeck(m)));
function buildDeck(m) {
  const d = new Deck(m);
  const chosen = new Set(m.top.map((v) => v.uc));
  const inDeck = (v) => m.total <= DECK_ALL || chosen.has(v.uc) || String(v.uc?.elite_status ?? '').toUpperCase() === 'DOMAIN_COVERAGE_PICK'
    || String(v.uc?.best_of_best ?? '').trim().toUpperCase() === 'Y';
  const deckCount = m.ranked.filter(inDeck).length;
  cover(d, m); contents(d, m); shortlistSlides(d, m); summary(d, m); purpose(d, m); guide(d, m); portfolio(d, m); topIndex(d, m, deckCount);
  for (const dom of m.domains) {
    domainSlide(d, m, dom);
    for (const v of dom.useCases.filter(inDeck)) {
      useCaseSlide(d, m, v);
    }
  }
  valueSlide(d, m);
  const pages = Math.max(1, Math.ceil(m.ranked.length / INDEX_ROWS));
  const per = Math.max(1, Math.ceil(m.ranked.length / pages));
  for (let p = 0; p < pages; p += 1) indexSlide(d, m, m.ranked.slice(p * per, (p + 1) * per), p + 1, pages);
  methodology(d, m); glossary(d, m);
  roadmap(d, m); disclaimerSlide(d, m); if (m.includeInfographic) infographicSlide(d, m); // PDF order: At a glance before closing
  closing(d, m);
  return d;
}

// The slides of the deck with a title each, for the in-App View.
const modelOf = (args) => ({ ...(args.model || buildAgentModel(args)), layout: args.layout, appUrl: args.appUrl, sessionId: args.sessionId }); // agent.layout: 'infographic' (default) or 'standard'
export const agentPptxSlides = (args) => buildAgentDeck(modelOf(args)).slides;

// The PPTX file. In the browser a blob is the one output pptxgenjs compresses; Node has no zip blob.
export async function buildAgentPptx(args) {
  const { pptx } = buildAgentDeck(modelOf(args));
  if (typeof window !== 'undefined') return new Uint8Array(await (await pptx.exportPresentation({ compression: true })).arrayBuffer());
  return new Uint8Array(await pptx.write({ outputType: 'uint8array' }));
}
