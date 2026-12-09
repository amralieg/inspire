// D-C52-20 (REQ-023): the launcher of a session sees the rename pencil even without CAN MANAGE; a person who is neither does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai', canManage: false };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};

async function pencils(mayRename) {
  const sessions = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, mayRename } : s));
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: REVIEW_RESULTS }, '', { mount });
  const card = ui.page.locator('[data-use-case-no="N01-U01"]');
  await card.waitFor();
  const count = await card.getByRole('button', { name: /^Rename / }).count();
  return { ui, count };
}

test('a person without CAN MANAGE who launched the session gets the rename pencil', async () => {
  const { ui, count } = await pencils(true);
  try { assert.ok(count >= 1, 'the launcher has a rename pencil'); } finally { await ui.close(); }
});

test('a person without CAN MANAGE who did not launch the session gets no rename pencil (must-exclude)', async () => {
  const { ui, count } = await pencils(false);
  try { assert.equal(count, 0, 'a reader has no rename pencil'); } finally { await ui.close(); }
});
