// FND-C52-01: Overview > Documents shows a loading state, not 'Not made yet', until the run's file list answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toDocuments, closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
const file = (name) => ({ name, path: `${GENERATED}/${name}`, is_directory: false, file_size: 90000, modified_at: Date.parse('2026-03-04T10:00:00Z') });

test('Documents panel shows loading, not Not made yet, while the files answer is pending', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.get('/api/workspace/list', async (_req, res) => { await gate; res.json({ files: [file('Acme_report.pdf')] }); });
  };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  try {
    await toDocuments(page);
    await page.getByText('Loading files').first().waitFor({ timeout: 20000 });
    assert.equal(await page.getByText('Not made yet').count(), 0, 'no Not made yet while the list is loading');
    release();
    await page.locator('[data-doc-file]').first().waitFor({ timeout: 20000 });
    assert.equal(await page.getByText('Not made yet').count() > 0, true, 'after the answer, missing documents say so');
  } finally {
    release();
    await ui.close();
  }
});
