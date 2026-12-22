import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE } from './implementFixtures.js';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

async function problems(page) {
  const header = page.locator('[data-pinned-name]');
  await header.waitFor();
  const out = [];
  const clamp = await header.locator('h2').evaluate((el) => getComputedStyle(el).webkitLineClamp);
  if (clamp !== '2') out.push('title-not-two-lines');
  const version = header.locator('span', { hasText: /^· v\d+$/ });
  if (await version.count()) {
    const [v, meta] = await Promise.all([version.first().boundingBox(), header.locator('[data-use-case-meta]').boundingBox()]);
    if (!(v.y >= meta.y - 1 && v.y + v.height <= meta.y + meta.height + 1)) out.push('version-off-domain-line');
  }
  const boxes = await header.locator('button:visible').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      if (a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1) out.push('buttons-overlap');
    }
  }
  return { out, buttons: boxes.length };
}

async function withHeader(width, plant, run) {
  const ui = await openUi('implement', STUDIO_STATE);
  try {
    await ui.page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await ui.page.setViewportSize({ width, height: 800 });
    if (plant) await ui.page.addStyleTag({ content: plant });
    return await run(ui.page);
  } finally {
    await ui.close();
  }
}

test('REQ-145 must-keep: the real use case header has a two-line title, the version on the domain line and no overlapping buttons at 1280 and 1440', async () => {
  for (const width of [1280, 1440]) {
    const got = await withHeader(width, '', problems);
    assert.ok(got.buttons >= 2, 'the header has action buttons to compare');
    assert.deepEqual(got.out, [], `no problem at ${width}px`);
  }
});

test('REQ-145 must-fail: a one-line title and stacked buttons planted on the real header are caught', async () => {
  const plant = '[data-pinned-name] h2{-webkit-line-clamp:1 !important} [data-use-case-meta]{flex-wrap:nowrap !important;width:40px !important} '
    + '[data-pinned-name] button{position:absolute !important;top:0 !important;left:0 !important}';
  const got = await withHeader(1280, plant, problems);
  assert.ok(got.out.includes('title-not-two-lines'));
  assert.ok(got.out.includes('buttons-overlap'));
});
