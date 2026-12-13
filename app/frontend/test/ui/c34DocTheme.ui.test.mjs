// C34 (RC7W-W5-07, REQ-525/526): the design and theme picked on the wizard's Style page reach the files the wizard saves (real browser, real Generate click).
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { resolveTheme } from '../../src/lib/docgen/docStyles.js';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
const PICKED = ['Predict churn', 'Score upsell'];

async function savedWith(style, theme) {
  const saves = {};
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.post('/api/inspire/docs/save', (req, res) => { saves[req.body.name] = Buffer.from(String(req.body.content_base64 || ''), 'base64'); res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }); });
    app.get('/api/workspace/list', (_req, res) => res.json({ files: [] }));
  };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
    for (const n of PICKED) await page.getByRole('checkbox', { name: `Select ${n}`, exact: true }).check();
    await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
    const dialog = page.getByRole('dialog', { name: /Generate documents/ });
    await dialog.waitFor();
    const at = () => dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
    for (let i = 0; i < 9 && (await at()) !== 'style'; i += 1) await dialog.getByRole('button', { name: /^Next/ }).click();
    await dialog.locator(`[data-doc-style="${style}"]`).click();
    await dialog.locator(`[data-doc-theme="${theme}"]`).click();
    for (let i = 0; i < 9 && (await at()) !== 'review'; i += 1) await dialog.getByRole('button', { name: /^Next/ }).click();
    await dialog.getByRole('button', { name: /^✦?\s*Generate \d+ files?$/ }).click();
    const end = Date.now() + 90000;
    while (!/files? ready/.test(await dialog.innerText())) { if (Date.now() > end) throw new Error('timed out: files ready'); await new Promise((r) => setTimeout(r, 200)); }
  } finally { await ui.close(); }
  return saves;
}

// The fill colours a PDF paints ("r g b rg"), read from its inflated content streams.
function fills(pdf) {
  const out = new Set(); const text = pdf.toString('latin1');
  for (const m of text.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let body; try { body = zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch { continue; }
    for (const f of body.matchAll(/([\d.]+) ([\d.]+) ([\d.]+) rg/g)) out.add(`${f[1]} ${f[2]} ${f[3]}`);
  }
  return out;
}
const rgb = (hex) => [1, 3, 5].map((i) => +(parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(2)).join(' ');

// One test per design and theme: each makes its own wizard session and gets its own time limit.
for (const [style, theme] of [['original', 'light'], ['editorial_ink', 'light'], ['bold', 'light'], ['consulting', 'light'], ['original', 'dark'], ['editorial_ink', 'dark']]) {
  test(`the design and theme picked in the wizard reach the saved PDF page colour and PowerPoint (${style}, ${theme})`, async () => {
    const saved = await savedWith(style, theme);
    const pdf = Object.keys(saved).find((n) => /_catalog_.*\.pdf$/.test(n) || (/\.pdf$/.test(n) && !/_strategy\.pdf$/.test(n)));
    assert.ok(pdf && Object.keys(saved).some((n) => n.endsWith('.pptx')), `a PDF and a deck were saved: ${Object.keys(saved)}`);
    const bg = resolveTheme(style, 'databricks', '', theme).bg;
    assert.ok(fills(saved[pdf]).has(rgb(bg)), `${pdf}: ${style}/${theme} paints its page colour ${bg}`);
  });
}
