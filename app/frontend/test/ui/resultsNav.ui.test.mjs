import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const FOLDER = '/Workspace/Users/someone/inspire/acme';
const FILES = { 'Acme-catalog.pdf': 'pdf-bytes', 'Acme-catalog.xlsx': 'xlsx-bytes' };
const mount = (app) => {
  app.get('/api/workspace/list', (_req, res) => res.json({ files: Object.keys(FILES).map((name) => ({ name, path: `${FOLDER}/${name}`, is_directory: false, file_size: 2048 })) }));
  app.post('/api/inspire/docs/save', (req, res) => res.json({ path: `${req.body?.folder}/${req.body?.name}`, name: req.body?.name, size: 1 }));
  app.get('/api/workspace/export', (req, res) => res.type('application/octet-stream').send(FILES[String(req.query.path).split('/').pop()] || ''));
};
const sessions = REVIEW_SESSIONS.map((s) => (s.session_id === '42' ? { ...s, generation_path: FOLDER, widget_values: { ...s.widget_values, generation_path: FOLDER } } : s));
const STATE = { ...REVIEW_STATE, sessions };

const nav = (page) => page.getByRole('navigation', { name: 'Results sections' });
const item = (page, name) => nav(page).getByRole('tab', { name: new RegExp(`^${name}\\b`) });
const rail = (page) => page.locator('[data-results-nav-body]');
const list = (page) => page.getByRole('region', { name: 'Use case list' });
const cards = (page) => list(page).locator('[data-use-case-row]');
const summary = (page) => page.locator('[data-executive-summary]');
const figures = (page) => page.getByRole('region', { name: 'Figures of this run' });
const mvps = (page) => page.getByRole('group', { name: 'MVPs' });
const download = (page, name) => page.getByRole('button', { name: `Download ${name}` });

async function open(extra = {}) {
  const ui = await openUi('results', STATE, '', { mount, ...extra });
  await cards(ui.page).first().waitFor();
  return ui;
}

test('Results lands on Use cases: the nav lists Use cases and Overview in that order, the Domains tree sits under Use cases, and the summary, figures and files are not shown', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await nav(page).waitFor();
    assert.deepEqual((await nav(page).locator('[data-results-nav-item]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim().replace(/ \d+$/, '')), ['Use cases', 'Overview', 'Value Map']);
    assert.equal(await item(page, 'Use cases').getAttribute('aria-current'), 'page');
    assert.equal(await item(page, 'Overview').getAttribute('aria-current'), null);
    assert.match(await item(page, 'Use cases').innerText(), /6/, 'Use cases carries its count');
    assert.equal(await cards(page).count(), 6);
    assert.equal(await item(page, 'Use cases').getAttribute('aria-selected'), 'true', 'the open tab is selected');
    assert.equal(await rail(page).count(), 1, 'the rail sits under the tabs, in the Use cases view');
    assert.equal(await rail(page).getByRole('button', { name: /^Domains\b/ }).count(), 1, 'the Domains tree is under the tabs, in the Use cases view');
    assert.equal(await rail(page).getByRole('button', { name: /^Supply\b/ }).count(), 1);
    assert.equal(await summary(page).count(), 0);
    assert.equal(await figures(page).count(), 0);
    assert.equal(await download(page, 'Acme-catalog.pdf').count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the Domains tree folds and unfolds, and a domain narrows the cards', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const toggle = rail(page).getByRole('button', { name: /^Domains\b/ });
    const supply = rail(page).getByRole('button', { name: /^Supply\b/ });
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true', 'open by default');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await supply.count(), 0, 'folded: no domain shows');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    await supply.click();
    assert.equal(await cards(page).count(), 2);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Overview shows the executive summary first, then the figure tiles, with no value map (REQ-1551: it has its own tab), no use-case table, no build order and no cards; an MVP tile leads back to the cards it filters', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await item(page, 'Overview').click();
    assert.equal(await item(page, 'Overview').getAttribute('aria-current'), 'page');
    await summary(page).waitFor();
    await figures(page).waitFor();
    await mvps(page).waitFor();
    assert.equal(await figures(page).locator('[data-stat="Use Cases"]').count(), 1);
    // REQ-657 (Amr 2 Dec: "Executve summary at bottom, are you serious, should be top, with starts, then graph"): the summary, then the figures, then the value map.
    const order = await page.evaluate(() => ['[data-executive-summary]', 'section[aria-label="Figures of this run"]']
      .map((sel) => { const el = document.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : null; }));
    assert.ok(order.every((y) => y != null), `summary and figures show on Overview: ${order}`);
    assert.ok(order[0] < order[1], `REQ-657: executive summary first, then the figures (tops ${order})`);
    assert.equal(await page.locator('[data-value-map]').count(), 0, 'REQ-1551: the value map is not on Overview');
    // REQ-657: no use-case table on Overview (neither the All use cases table nor the per-use-case value rows), no Suggested build order, no Download Excel.
    assert.equal(await page.locator('[data-overview-table]').count(), 0, 'REQ-657: no All use cases table on Overview');
    assert.equal(await page.locator('[data-value-run-panel] table, [data-value-row]').count(), 0, 'REQ-657: no per-use-case value table on Overview');
    assert.equal(await page.getByText('Suggested build order').count(), 0, 'REQ-657: no Suggested build order on Overview');
    assert.equal(await page.getByRole('button', { name: /Download Excel/ }).count(), 0, 'REQ-657: Download Excel is not on Overview (it moves to Use cases, lane sw4b)');
    assert.equal(await cards(page).count(), 0);
    assert.equal(await list(page).count(), 0);
    assert.equal(await download(page, 'Acme-catalog.pdf').count(), 0);
    assert.equal(await rail(page).count(), 0, 'the rail shows only with Use cases');
    assert.equal(await page.getByRole('button', { name: /^Domains\b/ }).count(), 0, 'the Domains tree shows only with Use cases');
    await mvps(page).getByRole('button', { name: /^MVPs started/ }).click();
    assert.equal(await item(page, 'Use cases').getAttribute('aria-current'), 'page');
    assert.equal(await cards(page).count(), 1, 'the MVP filter is applied on the cards');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Overview > Documents shows the overall files with their Download button, and Download sends the same request as before', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await item(page, 'Overview').click();
    await page.locator('[data-overview-panel="documents"]').click();
    await download(page, 'Acme-catalog.pdf').first().waitFor({ timeout: 15000 });
    await download(page, 'Acme-catalog.xlsx').first().waitFor();
    assert.equal(await cards(page).count(), 0);
    assert.equal(await summary(page).count(), 0);
    const sent = page.waitForRequest((r) => new URL(r.url()).pathname === '/api/workspace/export' && r.url().includes('Acme-catalog.pdf'));
    await download(page, 'Acme-catalog.pdf').first().click();
    const request = await sent;
    assert.equal(new URL(request.url()).searchParams.get('path'), `${FOLDER}/Acme-catalog.pdf`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the view lives in the URL: it survives a reload and Back returns to the view before', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await item(page, 'Overview').click();
    await summary(page).waitFor();
    assert.match(page.url(), /view=overview/);
    await page.reload();
    await nav(page).waitFor();
    await until(async () => (await item(page, 'Overview').getAttribute('aria-current')) === 'page', 'Overview is the current view after the reload');
    await summary(page).waitFor();
    await page.goBack();
    await cards(page).first().waitFor();
    assert.equal(await item(page, 'Use cases').getAttribute('aria-current'), 'page');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('at 390 px the nav is a row of 3 tabs above the content and no view scrolls sideways', async () => {
  const ui = await open({ init: (page) => page.setViewportSize({ width: 390, height: 800 }) });
  const { page } = ui;
  try {
    await nav(page).waitFor();
    const tabs = await Promise.all(['Use cases', 'Overview', 'Value Map'].map((n) => item(page, n).boundingBox()));
    assert.ok(tabs.every((b) => Math.abs(b.y - tabs[0].y) < 2), `one row: ${JSON.stringify(tabs)}`);
    const cardTop = (await cards(page).first().boundingBox()).y;
    assert.ok(tabs.every((b) => b.y + b.height <= cardTop), 'tabs sit above the cards');
    const sideways = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert.equal(await sideways(), true, 'Use cases');
    const fold = rail(page).getByRole('button', { name: /^Domains\b/ });
    if ((await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
    assert.equal(await sideways(), true, 'Use cases with the Domains fold open');
    await item(page, 'Overview').click();
    await summary(page).waitFor();
    assert.equal(await sideways(), true, 'Overview');
    await page.locator('[data-overview-panel="documents"]').click();
    await download(page, 'Acme-catalog.pdf').first().waitFor({ timeout: 15000 });
    assert.equal(await sideways(), true, 'Overview, Documents');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('REQ-444: at 390 px the Domains fold starts open (aria-expanded true) and folds on a click', async () => {
  const ui = await open({ init: (page) => page.setViewportSize({ width: 390, height: 800 }) });
  const { page } = ui;
  try {
    await nav(page).waitFor();
    const fold = rail(page).getByRole('button', { name: /^Domains\b/ });
    assert.equal(await fold.getAttribute('aria-expanded'), 'true');
    await fold.click();
    assert.equal(await fold.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('right to left, the rail sits on the right of the content, under the tabs', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    const tabsBox = await nav(page).boundingBox();
    const side = await rail(page).boundingBox();
    assert.ok(tabsBox.y + tabsBox.height <= side.y + 1, 'the rail sits under the tabs');
    const content = await list(page).boundingBox();
    assert.ok(side.x >= content.x + content.width - 1, `rail ${JSON.stringify(side)} vs list ${JSON.stringify(content)}`);
    await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
    const sideLtr = await rail(page).boundingBox();
    const contentLtr = await list(page).boundingBox();
    assert.ok(sideLtr.x + sideLtr.width <= contentLtr.x + 1, 'left to right the rail is the left column');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('leaving Results leaves ?view= behind, so no other page carries it', async () => {
  const appMount = (app) => {
    mount(app);
    app.get('/api/defaults', (_req, res) => res.json({ envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com',
      warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' }));
    app.get('/api/showcase', (_req, res) => res.json({}));
  };
  const ui = await openUi('app', { ...STATE, knownRuns: ['42', '41', '50', '51', '60', '61'] }, '#/review/42', { mount: appMount });
  await cards(ui.page).first().waitFor();
  const { page } = ui;
  try {
    await item(page, 'Overview').click();
    await until(async () => new URL(page.url()).searchParams.get('view') === 'overview', 'the URL holds view=overview');
    await page.evaluate(() => { window.location.hash = '#/start'; });
    await page.getByRole('heading', { name: 'Welcome back' }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('view'), null, page.url());
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
