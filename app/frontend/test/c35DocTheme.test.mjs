// T-DOC-03 (RC7W-W5-07 repeat): 4 designs x Light/Dark give 8 different brief PDFs and 8 different infographics; every page of a Dark output sits on the dark page colour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { infographicFor } from '../src/lib/docgen/infographicApi.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const DESIGNS = ['original', 'editorial_ink', 'bold', 'consulting'];
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cells = DESIGNS.flatMap((d) => ['light', 'dark'].map((mode) => ({ d, mode, theme: resolveTheme(d, 'databricks', '', mode) })));

test('brief PDF: 8 different files, and every Dark page is on a dark ground', () => {
  const made = cells.map((c) => ({ ...c, pages: agentPdfPages({ ...ARGS, useCases: ROWS.slice(0, 3), theme: c.theme }) }));
  assert.equal(new Set(made.map((c) => c.pages.map((p) => p.svg).join('\n'))).size, 8);
  for (const c of made.filter((x) => x.mode === 'dark')) for (const p of c.pages) {
    const css = p.svg.match(/<style>([\s\S]*?)<\/style>/)[1];
    const cls = /<div xmlns="http:\/\/www.w3.org\/1999\/xhtml" class="([^"]*)"/.exec(p.svg)[1].split(' ');
    const rule = cls.includes('bleed') ? '\\.ap\\.bleed' : cls.includes('sand') ? '\\.ap\\.sand' : '\\.ap';
    const bg = new RegExp(`${rule} \\{[^}]*background: (#[0-9a-f]{6})`).exec(css)[1];
    assert.ok(lum(bg) < 0.15, `${c.d} dark ${p.kind} page ground ${bg}`);
  }
});

test('infographic: 8 different files, and a Dark one is drawn on the theme page colour', () => {
  const svgs = cells.map((c) => infographicFor(ROWS[0], { scenario: 'story', theme: c.theme }));
  assert.equal(new Set(svgs).size, 8);
  cells.forEach((c, i) => { if (c.mode === 'dark') assert.ok(svgs[i].includes(`fill="${c.theme.bg}"`) && !svgs[i].includes('fill="#FBF9F6"'), `${c.d} dark page`); });
});
