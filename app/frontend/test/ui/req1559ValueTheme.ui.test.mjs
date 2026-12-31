// REQ-1559 (Amr: "ok for option A, but use icons like the rest, follow app theme") and REQ-1536 (dark/light theme not working):
// the value page uses only the app icon set (lucide-react, as Home, Monitor and Review do) and only theme tokens, and light and dark render different backgrounds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const comp = (f) => path.join(frontend, 'src', 'components', f);
const read = (f) => fs.readFileSync(f, 'utf8');
// Every component of the value page: the page itself, its big number, the calculation behind it and the wizard that edits it.
const VALUE_FILES = ['ValueBigNumber.jsx', 'ValueHow.jsx', 'MvpValuePanel.jsx', 'CalculateValueDialog.jsx',
  ...['valueWizard', 'value'].flatMap((d) => fs.readdirSync(comp(d)).filter((f) => f.endsWith('.jsx')).map((f) => `${d}/${f}`))];
const TW_NAMED = 'white|black|gray|grey|slate|zinc|neutral|stone|red|green|blue|amber|yellow|emerald|indigo|purple|violet|orange|sky|teal|rose|cyan|lime|pink|fuchsia';

const COLOUR = new RegExp(`#[0-9a-fA-F]{3,8}\\b|\\brgba?\\(|\\bhsla?\\(|\\b(?:bg|text|border|ring|fill|stroke|from|to|via|divide|outline)-(?:\\[(?:#|rgb|hsl)[^\\]]*\\]|(?:${TW_NAMED})(?:-\\d+)?(?![\\w-]))|style=\\{\\{[^}]*(?:color|background|border)`);

test('REQ-1559 no hard-coded colour in the value page: every colour is a theme token', () => {
  const bad = [];
  for (const f of VALUE_FILES) {
    read(comp(f)).split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;
      const hit = line.match(COLOUR);
      if (hit) bad.push(`${f}:${i + 1}: ${hit[0]}`);
    });
  }
  assert.deepEqual(bad, []);
});

test('REQ-1559 the value page icons come from the app icon set and no emoji or text glyph stands in for one', async () => {
  for (const f of ['pages/LandingPage.jsx', 'pages/MonitorPage.jsx', 'pages/ResultsPage.jsx']) assert.match(read(path.join(frontend, 'src', f)), /from 'lucide-react'/, `${f} is the reference set`);
  assert.match(read(comp('ValueBigNumber.jsx')), /import \{[^}]*\} from 'lucide-react'/);
  const bad = [];
  for (const f of VALUE_FILES) {
    const s = read(comp(f));
    for (const m of s.matchAll(/<svg\b(?![^>]*role="img")/g)) bad.push(`${f}: inline <svg> icon`); // a role="img" svg is a data chart, not an icon
    for (const m of s.matchAll(/[←-⇿⌀-⏿■-◿☀-➿\u{1F000}-\u{1FAFF}]/gu)) if (m[0] !== '→') bad.push(`${f}: glyph ${m[0]}`); // the arrow in "before -> after" is text
  }
  assert.deepEqual(bad, []);
  const html = await renderPage();
  assert.ok((html.match(/<svg[^>]*lucide/g) || []).length >= 3, 'each tile carries a lucide icon');
});

const YEARLY = { currency: 'USD', total: { amount: 207889, unit: 'USD' }, projection: { years: [{ year: 1, likely: 83156 }, { year: 2, likely: 145522 }, { year: 3, likely: 207889 }], payback_months: 18, gross_only: false },
  parts: [{ id: 'cost', label: 'Cut cost', amount: 133920, inputs: [{ id: 'orders', label: 'orders', kind: 'count', value: 12400, source: 'data' }] }] };
const ANSWERS = { currency: 'USD', drivers: { cost: { on: true, source: 'data' } }, economics: { build_cost: 120000, run_cost_per_year: 20000 }, plan: { drivers: [{ id: 'cost', label: 'Cut cost' }], economic_factors: [] } };

async function renderPage() {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'r1559-')), 'v.cjs');
  await build({ stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as V } from './src/components/ValueBigNumber.jsx';", resolveDir: frontend, loader: 'jsx', sourcefile: 'x.jsx' }, bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  const b = createRequire(import.meta.url)(out);
  return b.renderToStaticMarkup(b.createElement(b.V, { yearly: YEARLY, answers: ANSWERS }));
}

test('REQ-1559 REQ-1536 light and dark give the value page root and cards different backgrounds, from the built theme', async () => {
  const html = await renderPage();
  const assets = path.join(frontend, 'dist', 'assets');
  const css = fs.readdirSync(assets).filter((f) => f.endsWith('.css')).map((f) => read(path.join(assets, f))).join('\n');
  const panel = read(comp('MvpValuePanel.jsx'));
  assert.match(panel, /data-mvp-value=""[^>]*className="[^"]*\bbg-surface\b/, 'the value page root is a themed surface');
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ colorScheme: 'light' })).newPage();
    await page.setContent(`<!doctype html><html><head><style>${css}</style></head><body><section data-mvp-value="" class="bg-surface border border-border">${html}</section></body></html>`);
    const read = () => page.evaluate(() => {
      const bg = (el) => getComputedStyle(el).backgroundColor;
      return { body: bg(document.body), root: bg(document.querySelector('[data-mvp-value]')), tiles: [...document.querySelectorAll('[data-value-tile]')].map(bg), big: getComputedStyle(document.querySelector('[data-value-big-number]')).color };
    });
    const light = await read();
    await page.evaluate(() => { document.documentElement.classList.add('dark'); });
    await page.waitForTimeout(450);
    const dark = await read();
    assert.notEqual(dark.root, light.root, `root ${light.root} -> ${dark.root}`);
    assert.ok(light.tiles.length === 3 && dark.tiles.length === 3);
    dark.tiles.forEach((t, i) => assert.notEqual(t, light.tiles[i], `card ${i} ${light.tiles[i]} -> ${t}`));
    assert.notEqual(dark.big, light.big, 'the big number text flips too');
  } finally { await browser.close(); }
});
