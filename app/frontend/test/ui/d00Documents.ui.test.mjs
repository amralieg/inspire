// d00_7 (RC7W-W5-02, RC7W-W3-06): Overview > Documents lists the files in the run folder with type and date.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toDocuments, closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
const stamp = Date.parse('2026-03-04T10:00:00Z');
const file = (name) => ({ name, path: `${GENERATED}/${name}`, is_directory: false, file_size: 90000, modified_at: stamp });

test('Overview lists saved documents with type and date', async () => {
  const files = [file('Acme_report.pdf'), file('Acme_deck.pptx')];
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.post('/api/inspire/docs/save', (req, res) => res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }));
    app.get('/api/workspace/list', (_req, res) => res.json({ files }));
  };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  const bad = [];
  page.on('response', (r) => { if (r.status() === 403) bad.push(r.url()); });
  try {
    await toDocuments(page);
    await page.locator('[data-doc-file]').first().waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-doc-file]').count(), 2, 'one row per saved file');
    assert.equal(await page.locator('[data-asset-type]').count(), 2, 'each row has a type');
    assert.equal(await page.locator('[data-asset-date]').count(), 2, 'each row has a date');
    assert.equal(await page.getByText('Not made yet').count() > 0, true, 'Excel is still not made, so only it says so');
    assert.equal(await page.locator('[data-overall-doc="pdf"]').getByText('Not made yet').count(), 0);
    assert.deepEqual(bad, []);
  } finally {
    await ui.close();
  }
});
