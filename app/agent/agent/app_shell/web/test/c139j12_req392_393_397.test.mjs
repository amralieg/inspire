import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { CURRENT, DECIDE, HISTORY, ROWS, SUMMARY, TABLE, appInfo, lister, openApp, serveDist, tracked } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const options = (experience) => ({ options: { modify: false, replace_edits: false, decisions: true, alerts: false, experience } });

const agentSurface = (page) => page.evaluate(() => ({
  surfaces: document.querySelectorAll('[data-rail], nav.side, [data-agent-page]').length,
  words: [...document.querySelectorAll('header.top [data-mode], [role="menuitem"]')].map((e) => e.textContent.trim()).filter((t) => /agent/i.test(t)),
}));

const panelShape = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.drawer');
  return {
    primaries: d.querySelectorAll('.dr-act .btn--pri').length,
    row: [...d.querySelectorAll('.dr-act .dr-acts > *')].map((e) => e.textContent.trim()).filter(Boolean),
    notes: d.querySelectorAll('textarea').length,
    forms: d.querySelectorAll('form.act-form').length,
  };
});

test('REQ-392 must-fail: a stub shell with an Agent menu item or an Agent page is flagged', async () => {
  const page = await browser.newPage();
  await page.setContent('<header class="top"><button data-mode>Screen</button></header><div role="menu"><button role="menuitem">Agent</button></div><nav class="side"></nav>');
  const seen = await agentSurface(page);
  assert.deepEqual(seen.words, ['Agent']);
  assert.equal(seen.surfaces, 1);
  await page.close();
});

for (const experience of ['agentic', 'both', 'ui']) {
  test(`REQ-392 must-keep: the real '${experience}' App shows no Agent entry in the top bar or the avatar menu`, async () => {
    const info = appInfo(options(experience));
    const { page, context } = await openApp(browser, served.base, info, { hash: `#/${info.pages[0].id}/work`, ready: '[data-mode-switch]' });
    try {
      await page.locator('[data-avatar-menu] button').first().click();
      await page.getByRole('menu').waitFor({ state: 'visible' });
      assert.ok(await page.getByRole('menuitem').count() > 0, 'the menu has its normal entries');
      assert.deepEqual(await agentSurface(page), { surfaces: 0, words: [] });
    } finally {
      await context.close();
    }
  });
}

test('REQ-393 must-fail: a stub shell that stays on #/<page>/agent and shows the Agent page is flagged', async () => {
  const page = await browser.newPage();
  await page.setContent('<div data-agent-page>Agent</div>');
  await page.evaluate(() => { location.hash = '#/p1/agent'; });
  const seen = await agentSurface(page);
  assert.equal(seen.surfaces, 1);
  assert.match(page.url(), /#\/p1\/agent$/);
  await page.close();
});

for (const experience of ['agentic', 'both', 'ui']) {
  test(`REQ-393 must-keep: a deep link to #/<page>/agent of a '${experience}' App lands on Work with no Agent page`, async () => {
    const info = appInfo(options(experience));
    const pageId = info.pages[0].id;
    const { page, context } = await openApp(browser, served.base, info, { hash: `#/${pageId}/agent` });
    try {
      await page.locator('[data-mode-switch] [data-mode="screen"][aria-pressed="true"]').waitFor({ timeout: 20000 });
      assert.equal((await agentSurface(page)).surfaces, 0);
      assert.match(page.url(), new RegExp(`#/${pageId}/work$`));
    } finally {
      await context.close();
    }
  });
}

const routes = () => tracked({
  records: lister(ROWS, { actions: true, changes: true, summary: SUMMARY }),
  'records/history': ({ json, url }) => {
    const key = url.searchParams.get('record_key');
    const i = ROWS.findIndex((r) => r.record_key === key);
    const current = { ...CURRENT, ...ROWS[i], valid_from_us: String(200 + i), action_owner: null, action_status: 'New' };
    return json(200, { ...HISTORY, record_key: key, versions: [current], current });
  },
}).routes;

test('REQ-397 must-fail: a stub panel with two primaries, a long row, two note boxes and two forms is flagged', async () => {
  const page = await browser.newPage();
  await page.setContent(`<dialog class="drawer" open><div class="dr-act"><div class="dr-acts"><button class="btn--pri">Mark done</button><button class="btn--pri">Other</button><button>Not an issue</button><button>Give to someone</button><button>Draft Message</button><button>Ask Genie to fix</button></div>
    <form class="act-form"><textarea></textarea></form><form class="act-form"><textarea></textarea></form></div></dialog>`);
  const shape = await panelShape(page);
  assert.equal(shape.primaries, 2);
  assert.equal(shape.row.length, 6);
  assert.equal(shape.notes, 2);
  assert.equal(shape.forms, 2);
  await page.close();
});

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`REQ-397 must-keep: the real record panel at ${vp.width}x${vp.height} has one primary, a short row, one note box, one form`, async () => {
    const { page } = await openApp(browser, served.base, appInfo(DECIDE, 1, TABLE), { routes: routes(), hash: '#/n01_u05/work' });
    await page.setViewportSize(vp);
    await page.waitForFunction(() => document.querySelectorAll('.card--table tbody tr').length > 0);
    await page.locator('.cell-t').first().click();
    await page.locator('dialog.drawer .dr-act').waitFor();
    assert.deepEqual(await panelShape(page), { primaries: 1, row: ['Resolve', 'Not an issue', 'Later', 'More'], notes: 1, forms: 1 });
    await page.close();
  });
}
