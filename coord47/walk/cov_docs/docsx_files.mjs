// docsx group helper: tiny readers for the generated PDF / PPTX / DOCX (no npm beyond playwright). Pure functions on a Buffer.
import { inflateRawSync, inflateSync } from 'node:zlib';

export function unzip(buf) {
  let e = buf.length - 22;
  while (e > 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  const files = {};
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10); const csize = buf.readUInt32LE(p + 20);
    const nl = buf.readUInt16LE(p + 28); const el = buf.readUInt16LE(p + 30); const cl = buf.readUInt16LE(p + 32); const off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    const ds = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28);
    const raw = buf.subarray(ds, ds + csize);
    files[name] = () => (method === 0 ? raw : inflateRawSync(raw));
    p += 46 + nl + el + cl;
  }
  return files;
}
const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const paras = (xml, pRe, tRe) => (xml.match(pRe) || []).map((p) => dec([...p.matchAll(tRe)].map((m) => m[1]).join(''))).filter((t) => t.trim());
export const LABELS = ['The opportunity.', 'The story.', 'What go/inspire did.', 'Where to start.', 'Next step.'];
// D-C52-01: the decided ONE-SLIDE short form may drop 'Where to start' (REQ-808/810/820, e2abc1926, c44ExecSummary.test.mjs); the long form needs all five.
export const requiredLabels = (oneSlide) => (oneSlide ? LABELS.filter((l) => l !== 'Where to start.') : LABELS);
export const ID_RE = /\b(?:[A-Z]{1,5}\d*(?:-U\d+|UC\d+)|UC\d{2,})\b/g;
const words = (t) => t.split(/\s+/).filter(Boolean).length;
const labelsIn = (t) => LABELS.filter((l) => t.includes(l.replace(/\.$/, '')));

export function pptxInfo(buf) {
  const z = unzip(buf);
  const names = Object.keys(z).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));
  const pres = z['ppt/presentation.xml'] ? z['ppt/presentation.xml']().toString() : '';
  const sz = /<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(pres) || [];
  const W = +sz[1] || 0; const H = +sz[2] || 0;
  const slides = names.map((n) => {
    const x = z[n]().toString();
    const text = paras(x, /<a:p>[\s\S]*?<\/a:p>|<a:p [\s\S]*?<\/a:p>/g, /<a:t[^>]*>([^<]*)<\/a:t>/g);
    const out = [...x.matchAll(/<a:off x="(-?\d+)" y="(-?\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>/g)].filter((m) => W && (+m[1] < -9525 || +m[2] < -9525 || +m[1] + +m[3] > W + 9525 || +m[2] + +m[4] > H + 9525)).length;
    const bg = /<p:bg>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"/.exec(x);
    const fills = [...x.matchAll(/<a:srgbClr val="([0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase());
    const rels = z[n.replace('slides/', 'slides/_rels/') + '.rels'] ? z[n.replace('slides/', 'slides/_rels/') + '.rels']().toString() : '';
    return { name: n, text, words: words(text.join(' ')), rtl: (x.match(/rtl="1"/g) || []).length, outOfBounds: out, bg: bg && bg[1].toUpperCase(), topFill: fills.slice(0, 6), priorityGraph: /overview:priority_graph/.test(x), rels };
  });
  const media = Object.keys(z).filter((n) => /^ppt\/media\//.test(n));
  const svgIds = {};
  for (const m of media.filter((n) => /\.svg$/.test(n))) svgIds[m] = [...new Set(z[m]().toString().match(ID_RE) || [])];
  const theme = z['ppt/theme/theme1.xml'] ? [...z['ppt/theme/theme1.xml']().toString().matchAll(/<a:(?:dk1|lt1|dk2|lt2|accent1|accent2)>[\s\S]*?(?:val|lastClr)="([0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase()) : [];
  const colors = {}; for (const n of names) for (const m of z[n]().toString().matchAll(/srgbClr val="([0-9A-Fa-f]{6})"/g)) colors[m[1].toUpperCase()] = (colors[m[1].toUpperCase()] || 0) + 1;
  return { colors, slideCount: slides.length, W, H, orientation: W > H ? 'landscape' : 'portrait', slides, media: media.length, svgIds, theme };
}

export function docxInfo(buf) {
  const z = unzip(buf);
  const x = z['word/document.xml']().toString();
  const ps = (x.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).map((p) => ({ xml: p, text: dec([...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('')) }));
  const first = ps.findIndex((p) => p.text.includes('The opportunity') || p.text.includes('opportunity'));
  const lastIx = ps.findIndex((p, i) => i >= first && first >= 0 && p.text.includes('Next step'));
  const span = first >= 0 && lastIx >= first ? ps.slice(first, lastIx + 1) : [];
  const breaks = span.filter((p) => /w:br w:type="page"|pageBreakBefore|w:sectPr/.test(p.xml)).length;
  const pg = /<w:pgSz([^>]*)\/>/.exec(x) || [];
  const fills = [...x.matchAll(/w:fill="([0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase());
  const colors = [...x.matchAll(/<w:color w:val="([0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase());
  const top = (a) => Object.entries(a.reduce((o, c) => ((o[c] = (o[c] || 0) + 1), o), {})).sort((p, q) => q[1] - p[1]).slice(0, 4).map((e) => e[0]);
  return {
    text: ps.map((p) => p.text), bidi: (x.match(/<w:bidi\b/g) || []).length, rtl: (x.match(/<w:rtl\b/g) || []).length, drawings: (x.match(/<w:drawing>/g) || []).length,
    execFound: span.length > 0, execParas: span.map((p) => p.text), execBreaks: breaks, execWords: words(span.map((p) => p.text).join(' ')), pageSize: pg[1] ? pg[1].trim() : '', pageBreaks: (x.match(/w:br w:type="page"/g) || []).length,
    topFills: top(fills), topColors: top(colors), media: Object.keys(z).filter((n) => /^word\/media\//.test(n)).length,
  };
}

const unesc = (s) => s.replace(/\\([0-7]{1,3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, '$1');

// c49: letters a CID text layer can carry, read from every ToUnicode CMap (bfchar <cid> <unicode>; bfrange single values).
function unicodeMapOf(s, streamOf) {
  const out = new Set();
  for (const m of s.matchAll(/\/ToUnicode\s+(\d+)\s+0\s+R/g)) {
    const cm = streamOf(+m[1]) || '';
    for (const b of cm.matchAll(/<([0-9A-Fa-f]{2,8})>\s*<([0-9A-Fa-f]{4,8})>/g)) { const cp = parseInt(b[2], 16); if (cp > 0x7f) out.add(String.fromCodePoint(cp)); }
  }
  return [...out].join('');
}
export function pdfInfo(buf) {
  const s = buf.toString('latin1');
  const objs = new Map();
  for (const m of s.matchAll(/(\d+) 0 obj([\s\S]*?)endobj/g)) objs.set(+m[1], m[2]);
  const streamOf = (id) => {
    const o = objs.get(id); if (!o) return '';
    const m = /stream\r?\n([\s\S]*)\r?\nendstream/.exec(o); if (!m) return '';
    const raw = Buffer.from(m[1], 'latin1');
    try { return /FlateDecode/.test(o) ? inflateSync(raw).toString('latin1') : raw.toString('latin1'); } catch (e) { return ''; }
  };
  const pages = [...objs.entries()].filter(([, o]) => /\/Type\s*\/Page\b(?!s)/.test(o)).map(([id, o]) => {
    const box = /\/MediaBox\s*\[([^\]]+)\]/.exec(o); const c = /\/Contents\s*(\d+) 0 R/.exec(o);
    const content = c ? streamOf(+c[1]) : '';
    const text = [];
    for (const m of content.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)) text.push(unesc(m[1]));
    for (const m of content.matchAll(/\[((?:\\.|[^\]\\])*)\]\s*TJ/g)) text.push([...m[1].matchAll(/\(((?:\\.|[^\\)])*)\)/g)].map((q) => unesc(q[1])).join(''));
    const bgm = /^q?\s*([\d.]+ [\d.]+ [\d.]+) rg/m.exec(content);
    const hex = (t) => t.split(' ').map((v) => Math.round(parseFloat(v) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
    const nums = box ? box[1].trim().split(/\s+/).map(Number) : [0, 0, 0, 0];
    return { id, w: Math.round(nums[2] - nums[0]), h: Math.round(nums[3] - nums[1]), text: text.join(' '), invisible: /3 Tr/.test(content), images: (o.match(/\/XObject|\/Im\d|\/I /g) || []).length || (/\/I Do/.test(content) ? 1 : 0), firstFill: bgm ? hex(bgm[1]) : null, lost: (text.join('').match(/\?/g) || []).length };
  });
  return { pageCount: pages.length, pages, direction: /\/Direction\s*\/?R2L/.test(s) ? 'R2L' : (/\/ViewerPreferences/.test(s) ? 'LTR-prefs' : 'none'), unicodeMap: unicodeMapOf(s, streamOf), lang: (/\/Lang\s*\(([^)]*)\)/.exec(s) || [])[1] || '', bytes: buf.length };
}

// The executive summary text on a page/slide/docx span: which of the five labelled paragraphs it holds.
export const execLabels = labelsIn;
export const wordCount = words;

// English-notation money left in a translated file (REQ-C47-CUJ-B-BUG-15). fr and ar put the currency after the number ("25,4 M $US", "25.4 مليون US$").
export const MONEY_LEAK = { compact: /[$€£¥]\s?\d[\d.,]*\s?[KMB]\b/g, prefixUsd: /(?<!US)\$\s?\d/g };
export const moneyLeaks = (code, t) => [...(t.match(MONEY_LEAK.compact) || []), ...(code === 'ja' ? [] : t.match(MONEY_LEAK.prefixUsd) || [])];
