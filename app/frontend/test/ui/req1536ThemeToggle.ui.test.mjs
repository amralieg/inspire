// REQ-1536 (Amr: "dark/light theme not working any more"): clicking the theme toggle flips the theme on <html> and the page background
// between light and dark on every page, and the choice survives a reload. Drives the real App, clicking the real toggle (no classList shortcut).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
const KNOWN = { ...REVIEW_STATE, knownRuns: ['42', '41'] };
const heading = (name) => (page) => page.locator('h1').filter({ hasText: new RegExp(`^${name}$`) }).waitFor({ timeout: 20000 });
const PAGES = {
  '#/home': (page) => page.getByRole('button', { name: 'Get Started' }).first().waitFor({ timeout: 20000 }),
  '#/start': (page) => page.getByRole('heading', { name: 'Welcome back' }).waitFor({ timeout: 20000 }),
  '#/monitor/42': heading('Monitor'),
  '#/review/42': heading('Review'),
};

const read = (page) => page.evaluate(() => ({
  dark: document.documentElement.classList.contains('dark'),
  html: document.documentElement.className,
  bg: getComputedStyle(document.body).backgroundColor,
  saved: (() => { try { return localStorage.getItem('inspire_theme'); } catch { return 'unreadable'; } })(),
}));
const settled = async (page) => { await page.waitForTimeout(450); return read(page); }; // body background-color transitions 0.25s

for (const [hash, ready] of Object.entries(PAGES)) {
  test(`REQ-1536 ${hash}: the toggle flips <html> and the background, and a reload keeps it`, async () => {
    const ui = await openUi('app', KNOWN, hash, { mount, init: (page) => page.emulateMedia({ colorScheme: 'light' }) });
    try {
      const { page } = ui;
      await ready(page); await idle(page);
      const light = await settled(page);
      assert.equal(light.dark, false, `starts light (html class "${light.html}")`);

      await page.getByRole('button', { name: 'Switch to dark mode' }).click();
      const dark = await settled(page);
      assert.equal(dark.dark, true, 'html gets the dark class after the click');
      assert.notEqual(dark.bg, light.bg, `background changes (light ${light.bg}, dark ${dark.bg})`);
      assert.equal(dark.saved, 'dark', 'the choice is saved');

      await page.reload();
      await ready(page); await idle(page);
      const kept = await settled(page);
      assert.equal(kept.dark, true, 'dark survives a reload');
      assert.equal(kept.bg, dark.bg, 'the dark background survives a reload');

      await page.getByRole('button', { name: 'Switch to light mode' }).click();
      const back = await settled(page);
      assert.equal(back.dark, false, 'html loses the dark class on the second click');
      assert.equal(back.bg, light.bg, 'the light background returns');
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}

// Storage that throws (blocked third-party storage inside an embedded App, private windows) used to blank the whole page from the theme provider.
test('REQ-1536 blocked storage: the page still renders and the toggle still flips <html> and the background (not saved)', async () => {
  const ui = await openUi('app', KNOWN, '#/start', { mount, init: async (page) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.addInitScript(() => {
      const real = Storage.prototype;
      const getItem = real.getItem; const setItem = real.setItem;
      real.getItem = function (k) { if (String(k).startsWith('inspire_theme')) throw new DOMException('blocked', 'SecurityError'); return getItem.call(this, k); };
      real.setItem = function (k, v) { if (String(k).startsWith('inspire_theme')) throw new DOMException('blocked', 'SecurityError'); return setItem.call(this, k, v); };
    });
  } });
  try {
    const { page } = ui;
    await PAGES['#/start'](page); await idle(page);
    const light = await settled(page);
    assert.equal(light.dark, false);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    const dark = await settled(page);
    assert.equal(dark.dark, true, 'html gets the dark class although nothing can be saved');
    assert.notEqual(dark.bg, light.bg, 'background changes');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-1536 #/home: the background is the new theme at the click itself, not after a transition a busy landing page never starts', async () => {
  const ui = await openUi('app', KNOWN, '#/home', { mount, init: (page) => page.emulateMedia({ colorScheme: 'light' }) });
  try {
    const { page } = ui;
    await PAGES['#/home'](page); await idle(page);
    const light = await settled(page);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    const atClick = await read(page);
    const dark = await settled(page);
    assert.notEqual(dark.bg, light.bg, `background changes (light ${light.bg}, dark ${dark.bg})`);
    assert.equal(atClick.bg, dark.bg, `background is dark right at the click (got ${atClick.bg}, dark ${dark.bg})`);
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    const backAtClick = await read(page);
    assert.equal(backAtClick.bg, light.bg, `background is light right at the second click (got ${backAtClick.bg}, light ${light.bg})`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
