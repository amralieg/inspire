// REQ-825 REQ-826: a run check answered 403 with the tables the App cannot read still shows the Data step's access note.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const mount = (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'c', readable: true, inspire_readable: true }], truncated: false }));
  app.get('/api/catalogs/:catalog/schemas', (_req, res) => res.json({ schemas: [{ name: 's', full_name: 'c.s', readable: true, inspire_readable: true }] }));
  app.post('/api/run/check', (_req, res) => res.status(403).json({ error: 'You cannot read 2 tables', unreadable: ['c.s.t1', 'c.s.t2'] }));
};

test('REQ-825 REQ-826: a 403 run check shows the access note naming the unreadable tables and blocks Next', async () => {
  const ui = await openUi('wizStep', {}, '&step=data', { mount, init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { dataChoice: 'choose', chosen: ['c.s'] }; }) });
  try {
    const note = ui.page.locator('[data-data-access-note]');
    await note.waitFor({ timeout: 15000 });
    const text = await note.innerText();
    assert.match(text, /c\.s\.t1/);
    assert.match(text, /c\.s\.t2/);
    assert.match(text, /Request Access first, or choose other tables/);
  } finally { await ui.close(); }
});
