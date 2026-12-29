import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RESULTS, STUDIO_STATE } from './implementFixtures.js';
import { closeBrowser, openUi, setDark } from './uiSupport.mjs';

test.after(closeBrowser);

const ROOT = new URL('../../../', import.meta.url);

// REQ-145: the selected use case header wraps cleanly: no overlapping action buttons, a two-line title, and "· v1" on the domain line.
test('REQ-145 the selected use case header: title wraps to two lines with a tooltip, version stays on the domain line, action buttons do not overlap', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    for (const [width, height] of [[1280, 800], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      const header = page.locator('[data-pinned-name]');
      await header.waitFor();
      const title = header.locator('h2');
      const clamp = await title.evaluate((el) => getComputedStyle(el).webkitLineClamp);
      assert.equal(clamp, '2', `the title wraps to two lines before it truncates at ${width}px`);
      assert.equal(await title.getAttribute('title'), await title.textContent(), 'the full name is a tooltip');
      const version = header.locator('span', { hasText: /^· v\d+$/ });
      if (await version.count()) {
        const [v, meta] = await Promise.all([version.first().boundingBox(), header.locator('[data-use-case-meta]').boundingBox()]);
        assert.ok(v.y >= meta.y - 1 && v.y + v.height <= meta.y + meta.height + 1, `"· v" stays on the domain line at ${width}px`);
      }
      const buttons = await header.locator('button:visible').evaluateAll((els) => els.map((el) => {
        const r = el.getBoundingClientRect();
        return { label: el.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height };
      }));
      for (let i = 0; i < buttons.length; i += 1) {
        for (let j = i + 1; j < buttons.length; j += 1) {
          const a = buttons[i];
          const b = buttons[j];
          const overlap = a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
          assert.ok(!overlap, `"${a.label}" and "${b.label}" do not overlap at ${width}px`);
        }
      }
    }
  } finally {
    await ui.close();
  }
});

const LONG_NAME = 'Protect Tokyo flagship store revenue from seasonal churn by finding the shoppers who are about to leave early';
const LONG_RESULTS = { ...RESULTS, domains: RESULTS.domains.map((d, i) => (i ? d : { ...d, use_cases: d.use_cases.map((u, j) => (j ? u : { ...u, Name: LONG_NAME })) })) };

test('REQ-145 a long use case name is shown whole, "· v1" is one unbroken piece on the domain line, and the buttons never overlap at 1440 and 1280, light and dark', async () => {
  const ui = await openUi('implement', { ...STUDIO_STATE, results: LONG_RESULTS });
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    for (const dark of [false, true]) {
      await setDark(page, dark);
      for (const [width, height] of [[1440, 900], [1280, 800]]) {
        const where = `${dark ? 'dark' : 'light'} ${width}px`;
        await page.setViewportSize({ width, height });
        const header = page.locator('[data-pinned-name]');
        const title = header.locator('h2');
        await title.waitFor();
        assert.equal((await title.textContent()).trim(), LONG_NAME, `the long name is the title at ${where}`);
        assert.equal(await title.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1 && getComputedStyle(el).textOverflow !== 'ellipsis'), true, `the title is not cut at ${where}`);
        const version = header.locator('span', { hasText: /^· v\d+$/ });
        assert.equal(await version.count(), 1, `the version is shown at ${where}`);
        const [v, meta] = await Promise.all([version.boundingBox(), header.locator('[data-use-case-meta]').boundingBox()]);
        assert.ok(v.height < 24, `"· v1" is one line, not split across lines at ${where} (${v.height})`);
        assert.ok(v.y >= meta.y - 1 && v.y + v.height <= meta.y + meta.height + 1, `"· v1" sits inside the domain line at ${where}`);
        const buttons = await header.locator('button:visible').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { label: el.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height }; }));
        assert.ok(buttons.length >= 2, `the header has its buttons at ${where}`);
        for (let i = 0; i < buttons.length; i += 1) {
          for (let j = i + 1; j < buttons.length; j += 1) {
            const a = buttons[i];
            const b = buttons[j];
            assert.ok(!(a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1), `"${a.label}" and "${b.label}" do not overlap at ${where}`);
          }
        }
      }
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

// REQ-145 (C47-CUJ-C-C17): on a 390px phone the header actions stay on one row, inside the viewport.
test('REQ-145 the selected use case header at 390px: Add or change features, Uninstall and Use case details share one row inside the viewport', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    const header = page.locator('[data-pinned-name]');
    await header.waitFor();
    const boxes = await header.locator('button:visible, a[href]:visible').evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect();
      return { label: (el.getAttribute('aria-label') || el.innerText || el.textContent).trim().slice(0, 30), left: r.left, right: r.right, mid: (r.top + r.bottom) / 2 };
    }));
    assert.ok(boxes.length >= 3, `the header has its action buttons: ${JSON.stringify(boxes)}`);
    assert.ok(Math.max(...boxes.map((b) => b.mid)) - Math.min(...boxes.map((b) => b.mid)) < 6, `one row at 390px: ${JSON.stringify(boxes)}`);
    for (const b of boxes) assert.ok(b.left >= -1 && b.right <= 391, `"${b.label}" is inside the viewport`);
  } finally {
    await ui.close();
  }
});

// REQ-146: the Best-of-Best reason names the use cases that meet the quality bar, not the whole catalog.
test('REQ-146 the Best-of-Best short-list label counts only the use cases that meet the quality bar, in both notebook copies', async () => {
  const { readFile } = await import('node:fs/promises');
  const agent = await readFile(new URL('agent/agent/dbx_inspire_ai_agent.ipynb', ROOT), 'utf8');
  const copy = await readFile(new URL('dbx_inspire_ai_agent.ipynb', ROOT), 'utf8');
  assert.equal(agent, copy, 'the bundled notebook is byte-identical to the agent notebook');
  assert.equal(agent.includes('the catalog holds'), false, 'no label says the catalog holds the subset');
  // REQ-165 moved the wording into _quality_bar_count_text; REQ-146: found and meets are both the filtered list, never the catalog total.
  assert.ok(agent.includes('_quality_bar_count_text(catalog_size, len(use_cases), self.use_cases_quality)}, not more than'), 'the short-list label counts only the use cases that meet the bar, via the shared helper');
  const nb = JSON.parse(readFileSync(new URL('dbx_inspire_ai_agent.ipynb', ROOT), 'utf8'));
  assert.ok(nb.cells.some((c) => c.cell_type === 'code' && c.source.join('').includes('_quality_bar_count_text(catalog_size, len(use_cases), self.use_cases_quality)}, not more than')), 'the label is in a code cell');
});

// REQ-143 (Amr, verbatim: "Genie progress overlay the page not push it to the side"): the Build progress drawer overlays the page at
// every width. Opening it never squeezes the page: the page box and every card's x position stay the same, the drawer closes with
// its Close button and with Escape, and after it closes the card's Add or change features button is clickable.
test('REQ-143 / RC7-C-05 the Build progress drawer floats over the page, never pushing it, at 1024, 1280, 1440 and 1920: nothing sits under it, and it closes by Close and Escape', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  const boxes = () => page.evaluate(() => {
    const at = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width)]; };
    const pane = document.querySelector('[data-use-case-pane]');
    return {
      page: at(document.querySelector('[data-implement-page]')),
      pane: pane ? at(pane) : null,
      cards: [...document.querySelectorAll('[data-use-case-pane] [data-asset-tile], [data-use-case-pane] button:not([disabled])')]
        .filter((el) => el.getClientRects().length > 0).map((el) => at(el)[0]),
    };
  });
  const dialog = page.locator('[data-progress-dock] [data-progress-panel] [role="dialog"]');
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    for (const [width, height] of [[1024, 700], [1280, 800], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      const card = page.locator('[data-progress-card]');
      if (await card.getAttribute('data-progress-open') === 'true') await card.locator('[data-progress-show]').click();
      await page.locator('[data-progress-card][data-progress-open="false"]').waitFor();
      const closed = await boxes();
      await card.locator('[data-progress-show]').click();
      await dialog.waitFor();
      const open = await boxes();
      const drawer = await dialog.boundingBox();
      assert.ok(open.page[0] === closed.page[0], `the page keeps its left edge at ${width}px`);
      assert.deepEqual(open.page, closed.page, `the page width is unchanged while the drawer is open at ${width}px`);
      assert.deepEqual(open.pane, closed.pane, `the use case pane is not squeezed at ${width}px`);
      assert.equal(await page.locator('[data-implement-page]').evaluate((el) => el.style.paddingInlineEnd), '', `the page has no end padding for the drawer at ${width}px`);
      assert.ok(drawer.x + drawer.width > open.page[0] + open.page[1] - 1, `the drawer floats over the page's right edge at ${width}px`);
      const closeBtn = dialog.getByRole('button', { name: 'Close', exact: true });
      assert.equal(await closeBtn.isVisible(), true, `Close is visible at ${width}px`);
      await closeBtn.focus();
      assert.equal(await closeBtn.evaluate((el) => el === document.activeElement), true, `Close is focusable at ${width}px`);
      assert.ok(open.pane[0] === closed.pane[0], `the use case pane keeps its left edge at ${width}px`);
      await dialog.getByRole('button', { name: 'Close', exact: true }).click();
      await dialog.waitFor({ state: 'detached' });
      await card.locator('[data-progress-show]').click();
      await dialog.waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached', timeout: 5000 });
      const vibe = page.locator('[data-use-case-pane]').getByRole('button', { name: /^Add or change features/ }).first(); // sync value#13 c5d147fd6
      assert.ok(await vibe.count() > 0, 'the card has an Add or change features button');
      await vibe.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const r = await vibe.boundingBox();
      const hit = await vibe.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [r.x + r.width / 2, r.y + r.height / 2]);
      assert.equal(hit, true, `after the drawer closes, the Add or change features button is clickable at ${width}px`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
