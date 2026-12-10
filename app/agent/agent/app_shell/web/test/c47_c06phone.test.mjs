import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const TITLE = 'Passenger profiles that may belong to the same person';
const DASH = '#/n01_u05/dashboard';
const phone = (genie, hash = '') => openApp(browser, served.base, appInfo({}, 1, { title: TITLE }), { width: 390, height: 844, genie, hash, watch: (p) => p.emulateMedia({ reducedMotion: 'reduce' }) });

// C06 on a phone (Ask open): the tour opens from the avatar menu and its Next button can be clicked.
test('on a phone with Ask open, the tour popup shows and Next moves it on', async () => {
  const { page, context } = await phone('open');
  try {
    await page.locator('[data-mode="genie"]').click();
    await page.locator('[data-genie-full]').waitFor({ timeout: 20000 });
    await page.locator('[data-avatar-menu] button.av-b').click();
    await page.getByRole('menuitem', { name: 'Take the tour' }).click();
    await page.locator('.tour-pop').waitFor({ state: 'visible', timeout: 15000 });
    const first = await page.locator('.tour-step').innerText();
    await page.locator('[data-tour-next]').first().click({ timeout: 5000 });
    await page.waitForTimeout(600);
    assert.notEqual(await page.locator('.tour-step').innerText(), first, 'the tour moved to its next step');
  } finally { await context.close(); }
});

// C06 on a phone: the dashboard shows section help icons.
test('on a phone the dashboard carries a section help icon', async () => {
  const { page, context } = await phone('closed', DASH);
  try {
    await page.locator('[data-page-section], .kpi-v, .hcard').first().waitFor({ timeout: 20000 });
    assert.ok(await page.locator('[data-section-help]').count() > 0, 'a section help icon is on the page');
    assert.ok(await page.locator('[data-section-help]').first().isVisible(), 'and it is visible');
  } finally { await context.close(); }
});

// C06 on a phone: the title keeps some width with Ask open (REQ-168).
test('on a phone with Ask open, the use case title is not squeezed to 0 px', async () => {
  const { page, context } = await phone('open');
  try {
    await page.locator('[data-mode="genie"]').click();
    await page.locator('[data-genie-full]').waitFor({ timeout: 20000 });
    const w = await page.evaluate(() => document.querySelector('[data-switcher] .switch-t b').getBoundingClientRect().width);
    assert.ok(w > 27, `the title is ${Math.round(w)} px wide`);
  } finally { await context.close(); }
});
