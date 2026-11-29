// d9 acceptance (REQ-587 T-587-UI-10): the shared-finding note is mounted on the real session cards (Review rows), and its link always works.
// (1) a card merged into another shows "merged into <name>" and the link opens that card; a cross-domain card is marked;
// (2) with no onOpenCard handler the link is a plain href to the card route (never a dead preventDefault).
// Written before the fix; never edited after.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const SHARED = { 'N01-U02': { merged_into: 'N01-U01' }, 'N02-U01': { cross_domain: true } };
const shared = { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => ({ ...u, ...(SHARED[u.No] || {}) })) })) };
function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] }, use_cases: {} }));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
  app.get('/api/inspire/implement/usecase-assets', (_req, res) => res.json({ use_cases: {} }));
}

test('T-587-UI-10 d9-3: a Review row merged into another says so, its link opens the other card, and a cross-domain row is marked (must-fail on the base)', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: shared }, '', { mount });
  const { page } = ui;
  try {
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    const row = (no) => list.locator(`[data-use-case-row][data-use-case-no="${no}"]`);
    const note = row('N01-U02').locator('[data-shared-note]');
    await note.waitFor({ timeout: 15000 });
    assert.match(await note.innerText(), /merged into/i);
    assert.equal(await row('N01-U01').locator('[data-shared-note]').count(), 0, 'an ordinary card has no note');
    assert.match(await row('N02-U01').locator('[data-shared-note]').innerText(), /cross-domain/i);
    assert.equal(await row('N01-U01').getAttribute('data-open'), null, 'the target starts closed');
    await note.getByRole('link').click();
    await row('N01-U01').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-use-case-no="N01-U01"]')?.hasAttribute('data-open'), null, { timeout: 5000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('T-587-UI-10 d9-3: SharedFindingNote without onOpenCard renders a link that navigates (href to the card route, no preventDefault)', async () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const frontend = path.resolve(here, '../..');
  const require = createRequire(path.join(frontend, 'package.json'));
  const esbuild = require('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd9-note-')), 'runs.cjs');
  await esbuild.build({ entryPoints: [path.join(frontend, 'src/pages/RunsPage.jsx')], bundle: true, write: true, outfile: out, format: 'cjs', platform: 'node',
    jsx: 'automatic', loader: { '.jsx': 'jsx', '.js': 'jsx', '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl' }, logLevel: 'silent' });
  const { SharedFindingNote } = createRequire(import.meta.url)(out);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const html = renderToStaticMarkup(React.createElement(SharedFindingNote, { card: { id: 'uc-2', merged_into: 'uc-1' }, cards: [{ id: 'uc-1', name: 'One' }], sessionId: '5001' }));
  assert.match(html, /merged into/);
  const href = (/<a [^>]*href="([^"]+)"/.exec(html) || [])[1];
  assert.ok(href, 'the link has an href');
  assert.match(decodeURIComponent(href), /review\/5001\/uc-1/, 'the href is the card route');
  assert.match(html, /One/);
});
