// C06 on a phone (390x844): the tour advances on a click, a section help icon opens, and the title keeps its width and centre with Ask open (REQ-063, REQ-168).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const open = () => {
  const info = appInfo();
  return openApp(browser, served.base, info, { width: 390, height: 844, hash: `#/${info.pages[0].id}/dashboard` });
};

test('at 390 px the avatar menu starts the tour and its Next button advances it', async () => {
  const { page, context } = await open();
  await page.locator('[data-avatar-menu] button.av-b').click();
  await page.getByRole('menuitem', { name: 'Take the tour' }).click();
  await page.locator('.tour-pop').waitFor({ timeout: 15000 });
  const first = await page.locator('.tour-step').innerText();
  await page.locator('[data-tour-next]').first().click({ timeout: 5000 });
  await page.waitForTimeout(600);
  assert.notEqual(await page.locator('.tour-step').innerText(), first, 'the tour moved to the next step');
  await context.close();
});

test('at 390 px a section help icon is visible and opens its help', async () => {
  const { page, context } = await open();
  const help = page.locator('[data-section-help]').first();
  await help.waitFor({ state: 'visible', timeout: 20000 });
  await help.click({ timeout: 5000 });
  assert.ok(await page.locator('.tour-pop, [role=dialog]').count(), 'the help icon opened a help dialog');
  await context.close();
});

test('at 390 px the title has width and sits in the centre of the header, in Screen and in Genie mode', async () => {
  const { page, context } = await open();
  await page.locator('[data-mode-switch]').waitFor({ timeout: 20000 });
  for (const mode of ['screen', 'genie']) {
    await page.locator(`[data-mode=${mode}]`).click();
    await page.waitForTimeout(800);
    const g = await page.evaluate(() => {
      const r = document.querySelector('header.top .mark-t b, header.top [data-switcher] .switch-t b').getBoundingClientRect();
      return { w: r.width, cx: r.left + r.width / 2, vw: innerWidth };
    });
    assert.ok(g.w > 0, `${mode}: the title is ${g.w}px wide`);
    assert.ok(Math.abs(g.cx - g.vw / 2) <= 4, `${mode}: the title centre ${Math.round(g.cx)} is not the viewport centre ${g.vw / 2}`);
  }
  await context.close();
});
