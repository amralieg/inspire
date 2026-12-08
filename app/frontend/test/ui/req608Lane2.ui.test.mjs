// REQ-608 lane 2 (Get Started page, ShowcaseBar, LinksStep, PortfolioCards): the per-finding assertions live in req608S2, c22Ui2, c19Ux1Shell (proposal#3) and c19Ux4Steps (proposal#16);
// this file adds the lane acceptance: the ui-flow-review probe is clean on the page (no hidden 2-6 option choice, plain choice, small target, low contrast).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));

const STATE = { catalogs: ['main', 'other'], schemas: { main: ['s', 't'], other: ['u'] }, tables: { 'main.s': ['orders', 'salaries'], 'main.t': ['stock'], 'other.u': ['x'] } };

test('lane 2 acceptance: the Get Started page with profiles and a catalog picked passes the probe', async () => {
  const ui = await openUi('launch', STATE);
  try {
    const { page } = ui;
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').waitFor();
    const p = await probe(page);
    assert.deepEqual([p.hiddenChoices, p.plainChoices, p.smallTargets, p.lowContrast], [[], [], [], []]);
    assert.deepEqual(p.longLists, []);
  } finally { await ui.close(); }
});
