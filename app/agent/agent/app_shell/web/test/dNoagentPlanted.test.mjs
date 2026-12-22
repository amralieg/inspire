// D-NOAGENT (PRESENT, row-named): the Agent page is off for every experience: no Agent entry in the top bar or avatar menu, no Agent
// page, and a deep link to #/<page>/agent lands on Work. Must-keep runs the real built App; must-fail runs the same check on a planted
// stand-in page that still carries an Agent entry and page (page.setContent), so a check that always passes is caught.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

// What an Agent leak looks like on a page already open: an Agent menu or top-bar entry, an Agent page, or an address on /agent.
async function agentLeaks(page) {
  const leaks = [];
  await page.locator('[data-avatar-menu] button').first().click();
  const items = (await page.getByRole('menu').getByRole('menuitem').allInnerTexts()).map((t) => t.trim());
  if (items.some((t) => /agent/i.test(t))) leaks.push(`menu entry: ${items.join(', ')}`);
  await page.keyboard.press('Escape');
  if (await page.locator('[data-agent-page]').count()) leaks.push('Agent page shown');
  if (/\/agent$/.test(page.url())) leaks.push(`address ${page.url()}`);
  return leaks;
}

const options = (experience) => ({ options: { modify: false, replace_edits: false, decisions: true, alerts: false, experience } });

for (const experience of ['agentic', 'both', 'ui']) {
  test(`D-NOAGENT must-keep: the real '${experience}' App, opened on its Agent deep link, shows no Agent entry or page and lands on Work`, async () => {
    const info = appInfo(options(experience));
    const id = info.pages[0].id;
    const { page, context } = await openApp(browser, served.base, info, { hash: `#/${id}/agent` });
    try {
      await page.locator('[data-mode-switch] [data-mode="screen"][aria-pressed="true"]').waitFor({ timeout: 20000 });
      assert.deepEqual(await agentLeaks(page), []);
      assert.match(page.url(), new RegExp(`#/${id}/work$`));
    } finally { await context.close(); }
  });
}

test('D-NOAGENT must-fail: a stand-in page with an Agent menu entry, an Agent page and an /agent address is caught', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto(`${served.base}#/p/agent`);
    await page.setContent('<div data-avatar-menu><button>Menu</button></div><div role="menu"><button role="menuitem">Agent</button></div><section data-agent-page></section>');
    const leaks = await agentLeaks(page);
    assert.equal(leaks.length, 3, leaks.join(' | '));
    assert.match(leaks[0], /menu entry: Agent/);
    assert.equal(leaks[1], "Agent page shown");
    assert.match(leaks[2], /address .*\/agent$/);
  } finally { await context.close(); }
});
