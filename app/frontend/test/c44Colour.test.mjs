// C44 (REQ-823): the content pages of the agent PDF carry colour: tinted bands, coloured charts and tier colours, readable and printable.
// Live, the saturated-pixel fraction of a content page was 0.007-0.05 (target >= 0.08, >= 3 hues). Run without a browser, so the fraction is
// computed from geometry the page states itself: the page-box bands in its CSS (width x height) and the filled <rect>s of its charts (width x height).
// A colour counts as saturated at HSV saturation >= 0.4 and a channel spread >= 48; hues are 30-degree buckets of every saturated background or fill
// the page uses (its CSS rules whose class is on the page, inline backgrounds, SVG fills). Text on a band must read at 4.5:1.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { contrastRatio } from '../src/lib/docgen/docStyles.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const rows = Object.entries(show.inspire).find(([k]) => k.startsWith('GET /api/inspire/results?'))[1].body.results.domains.flatMap((d) => d.use_cases);
const ARGS = { businessName: 'Retail', useCases: rows, values: {}, language: 'English', date: '2026-11-27', foundations: [], summary: ['Retail sells through stores and the web.'] };
const AREA = 794 * 1123;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hsv = (h) => { const [r, g, b] = rgb(h); const mx = Math.max(r, g, b); const d = mx - Math.min(r, g, b); const hue = d === 0 ? 0 : (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; return { s: mx ? d / mx : 0, d, hue }; };
const saturated = (h) => { const c = hsv(h); return c.s >= 0.4 && c.d >= 48; };
const HEXES = /#[0-9a-f]{6}\b/gi;
const hexOf = (v) => (v.match(HEXES) || []).filter(saturated);

function measure(p) {
  const css = p.svg.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  const body = p.svg.slice(p.svg.indexOf('</style>'));
  const classes = new Set([...body.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)));
  let area = 0; const hues = new Set(); const bands = [];
  for (const [, sel, decl] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const bg = decl.match(/background(?:-color)?:\s*([^;]+)/)?.[1]; const hex = bg ? hexOf(bg) : [];
    if (!hex.length) continue;
    const sels = sel.split(',').map((x) => x.trim()).filter((x) => { // a rule of a class this page does not use paints nothing
      const last = x.split(/[\s>]+/).pop().replace(/::?[\w-]+(\([^)]*\))?/g, '');
      return last.startsWith('.') && last.slice(1).split('.').every((c) => classes.has(c));
    });
    if (!sels.length) continue;
    hex.forEach((c) => hues.add(Math.floor(hsv(c).hue / 30)));
    for (const s of sels) { // a page-box band (the running header or footer): its own width and height
      if (!/\.(hdr|ftr)$/.test(s)) continue;
      const h = Number(decl.match(/(?:^|[;\s])height:\s*(\d+)px/)?.[1] || 0); const w = decl.includes('left: 0') && decl.includes('right: 0') ? 794 : 0;
      area += h * w; bands.push({ sel: s, bg: hex[0] });
    }
  }
  for (const m of body.matchAll(/style="[^"]*background:\s*([^;"]+)/g)) hexOf(m[1]).forEach((c) => hues.add(Math.floor(hsv(c).hue / 30)));
  for (const m of body.matchAll(/<rect\b[^>]*>/g)) {
    const t = m[0]; const f = t.match(/\bfill="(#[0-9a-f]{6})"/i)?.[1]; if (!f || !saturated(f)) continue;
    hues.add(Math.floor(hsv(f).hue / 30));
    area += Number(t.match(/\bwidth="([\d.]+)"/)?.[1] || 0) * Number(t.match(/\bheight="([\d.]+)"/)?.[1] || 0);
  }
  return { fraction: area / AREA, hues: hues.size, bands, css };
}

const content = agentPdfPages(ARGS).filter((p) => !/class="ap[^"]*\bbleed\b/.test(p.svg) && !['cover', 'closing'].includes(p.kind));
const kinds = [...new Set(content.map((p) => p.kind))];

test('C44 REQ-823: every content page kind has a saturated fraction >= 0.08 and >= 3 hues', () => {
  assert.ok(kinds.length >= 10, `${kinds.join(', ')}`);
  for (const k of kinds) {
    const m = measure(content.find((p) => p.kind === k));
    assert.ok(m.fraction >= 0.08, `${k}: saturated fraction ${m.fraction.toFixed(3)} < 0.08`);
    assert.ok(m.hues >= 3, `${k}: ${m.hues} hues < 3`);
  }
});

test('C44 REQ-823: text on a coloured band reads at 4.5:1 (header and footer)', () => {
  const { css, bands } = measure(content[0]);
  assert.ok(bands.length >= 2, 'a header band and a footer band');
  const colour = (sel) => css.slice(css.indexOf(sel)).match(/[\s;]color:\s*(#[0-9a-f]{6})/i)?.[1];
  for (const b of bands) {
    const ink = colour('.ap .hdr, .ap .ftr');
    assert.ok(ink, `${b.sel}: the text colour on the band is set`);
    assert.ok(contrastRatio(ink, b.bg) >= 4.5, `${b.sel}: ${ink} on ${b.bg}`);
  }
});

test('C44 REQ-823: the section header band is tinted and reads at 4.5:1', () => {
  const heads = content.map((p) => p.svg.match(/<div class="sechd"[^>]*style="[^"]*"/)?.[0]).filter(Boolean);
  assert.ok(heads.length >= 6, `${heads.length} section headers carry a tint`);
  for (const h of heads) {
    const tint = h.match(/background:\s*(#[0-9a-f]{6})([0-9a-f]{2})/i); assert.ok(tint, h);
    const over = rgb(tint[1]).map((v, i) => Math.round(v * (parseInt(tint[2], 16) / 255) + 255 * (1 - parseInt(tint[2], 16) / 255)));
    const flat = `#${over.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    assert.ok(contrastRatio('#1f2a33', flat) >= 4.5, `title ink on ${flat}`);
  }
});
