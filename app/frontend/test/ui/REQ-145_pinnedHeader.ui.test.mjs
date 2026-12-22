import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE } from './implementFixtures.js';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

async function headerProblems(page, width, height) {
  await page.setViewportSize({ width, height });
  const header = page.locator('[data-pinned-name]');
  await header.waitFor();
  const problems = [];
  const title = header.locator('h2');
  if ((await title.evaluate((el) => getComputedStyle(el).webkitLineClamp)) !== '2') problems.push('title does not wrap to two lines');
  const version = header.locator('span', { hasText: /^· v\d+$/ });
  if (await version.count()) {
    const [v, meta] = await Promise.all([version.first().boundingBox(), header.locator('[data-use-case-meta]').boundingBox()]);
    if (!(v.y >= meta.y - 1 && v.y + v.height <= meta.y + meta.height + 1)) problems.push('version off the domain line');
  }
  const buttons = await header.locator('button:visible').evaluateAll((els) => els.map((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  }));
  assert.ok(buttons.length >= 2, 'the header has action buttons');
  for (let i = 0; i < buttons.length; i += 1) {
    for (let j = i + 1; j < buttons.length; j += 1) {
      const a = buttons[i];
      const b = buttons[j];
      if (a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1) problems.push('buttons overlap');
    }
  }
  return problems;
}

test('REQ-145 must-keep: the real use case header has a two-line title, the version on the domain line and no overlapping buttons at 1280 and 1440', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  try {
    await ui.page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    for (const [w, h] of [[1280, 800], [1440, 900]]) assert.deepEqual(await headerProblems(ui.page, w, h), [], `${w}px`);
  } finally {
    await ui.close();
  }
});

test('REQ-145 must-fail: a header rendered with the original defects (one-line title, wrapping version, stacked buttons) is caught', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  try {
    await ui.page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await ui.page.addStyleTag({ content: '[data-pinned-name] h2{-webkit-line-clamp:1!important;display:block!important;overflow:hidden;white-space:nowrap}[data-pinned-name] button{position:absolute!important;left:0!important;top:0!important}' });
    const found = await headerProblems(ui.page, 1280, 800);
    assert.ok(found.includes('title does not wrap to two lines'), found.join());
    assert.ok(found.includes('buttons overlap'), found.join());
  } finally {
    await ui.close();
  }
});
