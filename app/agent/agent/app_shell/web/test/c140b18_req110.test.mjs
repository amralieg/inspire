import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;

before(async () => {
  served = await serveDist();
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  served?.close();
});

const FEEDBACK = /feedback|reported issues|report an issue/i;

function ownerInfo() {
  const info = appInfo();
  info.pages[0].is_owner = true;
  info.pages[0].reports = { ready: true, note: '', where: '' };
  return info;
}

const menuLabels = (page) => page.locator('[data-avatar-menu] [role="menuitem"]').allInnerTexts();
const feedbackItems = (labels) => labels.filter((t) => FEEDBACK.test(t));

async function openMenu(page) {
  await page.locator('[data-avatar-menu] button').first().click();
  await page.getByRole('menuitem', { name: 'Settings' }).waitFor({ timeout: 20000 });
}

test('REQ-110: the avatar menu holds no feedback entry, and the Settings footer holds the Feedback group', async () => {
  const { page, context, seen } = await openApp(browser, served.base, ownerInfo(), { width: 1280, height: 900 });
  try {
    await openMenu(page);
    assert.deepEqual(feedbackItems(await menuLabels(page)), [], 'must-keep: the shipped menu has no feedback wording');
    await page.getByRole('menuitem', { name: 'Settings' }).click();
    const feedback = page.locator('[data-group="feedback"]');
    await feedback.waitFor({ timeout: 20000 });
    assert.equal(await feedback.locator('h3').innerText(), 'Feedback');
    assert.ok(await feedback.getByRole('button', { name: 'Report an issue', exact: true }).isVisible());
    assert.deepEqual(seen.errors, []);
  } finally {
    await context.close();
  }
});

test('REQ-110 must-fail: a Feedback entry planted in the real avatar menu is caught', async () => {
  const { page, context } = await openApp(browser, served.base, ownerInfo(), { width: 1280, height: 900 });
  try {
    await openMenu(page);
    await page.evaluate(() => {
      const first = document.querySelector('[data-avatar-menu] [role="menuitem"]');
      const planted = first.cloneNode(true);
      planted.textContent = 'Feedback';
      first.parentElement.appendChild(planted);
    });
    assert.deepEqual(feedbackItems(await menuLabels(page)), ['Feedback'], 'the check sees the planted entry');
  } finally {
    await context.close();
  }
});
