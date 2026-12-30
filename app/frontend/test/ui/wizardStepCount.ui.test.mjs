import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' };
const labelCount = (page) => page.locator('[data-wizard-header] ol li').count();
const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });

test('the Build wizard step count shows no step labels while the spec and table load, then never changes (REQ-166)', async () => {
  let release;
  const held = new Promise((done) => { release = done; });
  const ui = await openUi('wizard', { me: ME }, '', {
    init: async (page) => {
      await page.route('**/api/inspire/implement/context?*', async (route) => {
        await held;
        await route.continue();
      });
    },
  });
  const { page, pageErrors } = ui;
  try {
    const during = [];
    for (let i = 0; i < 8; i += 1) {
      during.push(await labelCount(page));
      await sleep(100);
    }
    assert.equal(await page.locator('[data-step-bar-loading]').count(), 1, 'a loading line stands in for the step bar');
    release();
    await page.locator('[data-wizard-header] ol li').first().waitFor({ timeout: 15000 });
    const final = await labelCount(page);
    assert.ok(final > 0, 'the step bar shows once the spec is known');
    // REQ-166 (owner ask, D-AMR-02): no step labels at all until the spec and table are known, so the count never jumps.
    assert.ok(during.every((n) => n === 0), `no step labels show while the spec and table load, saw ${during.join(',')} then ${final}`);
    const after = [];
    for (let i = 0; i < 8; i += 1) {
      after.push(await labelCount(page));
      await sleep(100);
    }
    assert.deepEqual([...new Set(after)], [final], `the count never changes after it first shows, saw ${after.join(',')}`);
    assert.deepEqual(pageErrors, []);
  } finally {
    release();
    await ui.close();
  }
});

test('REQ-166 planted: extra step labels shown while the spec loads are counted by the same probe', async () => {
  let release;
  const held = new Promise((done) => { release = done; });
  const ui = await openUi('wizard', { me: ME }, '', {
    init: async (page) => {
      await page.route('**/api/inspire/implement/context?*', async (route) => {
        await held;
        await route.continue();
      });
    },
  });
  const { page } = ui;
  try {
    assert.equal(await labelCount(page), 0);
    await page.evaluate(() => {
      const ol = document.createElement('ol');
      for (let i = 0; i < 9; i += 1) ol.appendChild(document.createElement('li'));
      document.querySelector('[data-wizard-header]').appendChild(ol);
    });
    assert.equal(await labelCount(page), 9, 'the planted 9 labels while loading are seen');
  } finally {
    release();
    await ui.close();
  }
});
