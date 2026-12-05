// RC3-W4b-01: the brief PDF and the deck follow the wizard's Style and Theme. Before, buildAgentPdf and buildAgentPptx drew the fixed teal/sand Inspire palette
// (DOC_COLORS) whatever the person chose; only the dialog preview and the infographic changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { generateDocs } from '../src/lib/generateDocs.js';
import { planFiles } from '../src/lib/docgen/docOptions.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const theme = (style, mode) => resolveTheme(style, 'databricks', '', mode);
const css = (args) => agentPdfPages(args)[0].svg.match(/<style>([\s\S]*?)<\/style>/)[1];
const hex = (h) => String(h).replace('#', '').toLowerCase();
const UCS = ROWS.slice(0, 3);
const A = { ...ARGS, useCases: UCS };

test('PDF: Dark paints the theme page colour and light text; Light stays the go/inspire original', () => {
  const light = css({ ...A, theme: theme('original', 'light') });
  const dark = css({ ...A, theme: theme('original', 'dark') });
  const t = theme('original', 'dark');
  assert.notEqual(dark, light);
  assert.match(dark, new RegExp(`\\.ap \\{[^}]*background: #${hex(t.bg)}`), 'dark page background is the theme bg');
  assert.match(dark, new RegExp(`color: #${hex(t.ink)}`), 'dark body text is the theme ink');
  assert.match(light, /\.ap \{[^}]*background: #ffffff/, 'light page stays white');
  assert.equal(css(A), light, 'no theme equals the original light theme');
});

test('PDF: each design has its own fonts and colours from the theme table', () => {
  const orig = css({ ...A, theme: theme('original', 'light') });
  const ink = css({ ...A, theme: theme('editorial_ink', 'light') });
  const t = theme('editorial_ink', 'light');
  assert.notEqual(ink, orig);
  assert.ok(ink.includes(t.fonts.body.split(',')[0].replace(/['"]/g, '')), `editorial ink body font ${t.fonts.body}`);
  assert.ok(!orig.includes(t.fonts.body.split(',')[0].replace(/['"]/g, '')) || t.fonts.body === theme('original', 'light').fonts.body, 'original does not use the editorial font');
  assert.ok(ink.includes(hex(t.bg)), 'editorial paper colour is on the page');
  assert.ok(ink.includes(hex(t.ink)), 'editorial ink colour is the text');
  const d = css({ ...A, theme: theme('editorial_ink', 'dark') });
  assert.match(d, new RegExp(`\\.ap \\{[^}]*background: #${hex(theme('editorial_ink', 'dark').bg)}`));
});

const bgOf = async (bytes) => {
  const zip = await JSZip.loadAsync(bytes);
  const m = await zip.file('ppt/slideMasters/slideMaster1.xml').async('string');
  const bg = /<p:bg>[\s\S]*?val="([0-9A-Fa-f]{6})"/.exec(m)?.[1];
  const slide = await zip.file('ppt/slides/slide2.xml').async('string');
  return { bg: bg?.toLowerCase(), slide, fonts: [...new Set([...slide.matchAll(/typeface="([^"]+)"/g)].map((x) => x[1]))] };
};

test('PPTX: slide background, text colours and font follow the theme and design', async () => {
  const lightO = await bgOf(await buildAgentPptx({ ...A, theme: theme('original', 'light') }));
  const darkO = await bgOf(await buildAgentPptx({ ...A, theme: theme('original', 'dark') }));
  const inkL = await bgOf(await buildAgentPptx({ ...A, theme: theme('editorial_ink', 'light') }));
  assert.equal(lightO.bg, 'ffffff');
  assert.equal(darkO.bg, hex(theme('original', 'dark').bg), 'dark deck page is the theme bg');
  assert.equal(inkL.bg, hex(theme('editorial_ink', 'light').bg));
  assert.ok(darkO.slide.toLowerCase().includes(hex(theme('original', 'dark').ink)), 'dark slide text is the theme ink');
  assert.notDeepEqual(inkL.fonts, lightO.fonts, 'the design changes the font face');
  assert.ok(inkL.fonts.some((f) => theme('editorial_ink', 'light').fonts.body.includes(f)), 'editorial ink font is used');
});

test('wire: the dialog payload (options.style, options.theme) reaches the saved deck', async () => {
  const options = { kinds: ['pptx'], languages: ['English'], layout: 'overall', style: 'editorial_ink', theme: 'dark', palette: 'databricks', customColor: '', columns: [] };
  const saved = {};
  const post = async (url, body) => { if (url.endsWith('/docs/save')) saved[body.name] = Buffer.from(body.content_base64, 'base64'); return {}; };
  const plan = planFiles(options, UCS);
  await generateDocs({ plan, options, useCases: UCS, values: {}, businessName: 'Acme', folder: 'f', post, sessionId: 1, onFile: () => {} });
  const [bytes] = Object.values(saved);
  assert.ok(bytes, 'a deck was saved');
  assert.equal((await bgOf(bytes)).bg, hex(theme('editorial_ink', 'dark').bg));
});

test('PPTX: Dark on the original design draws the footer wordmark and slide number in the theme ink, not the fixed navy', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx({ ...A, theme: theme('original', 'dark') }));
  const layouts = await Promise.all(Object.keys(zip.files).filter((f) => /slideLayouts\/slideLayout\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  const xml = layouts.join('');
  assert.ok(!/14263A/i.test(xml), 'no fixed navy ink on the dark ground');
  assert.ok(xml.toLowerCase().includes(hex(theme('original', 'dark').ink)), 'the footer uses the theme ink');
});
