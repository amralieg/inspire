// REQ-545: the use case header on the Implement page. One left-aligned, wrapping action row under the name and the meta row
// (Vibe, Uninstall, More last), the value line after it. REQ-752-c27 (Amr: "Score box"): the Inspire score is the shared StatBox score box, not meta text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { HARNESS_USE_CASE, STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

const SCORED = { ...HARNESS_USE_CASE, inspire_score: '8.9' };

const probe = (page) => page.evaluate(() => {
  const header = document.querySelector('header[data-pinned-name]');
  const box = (el) => { const r = el?.getBoundingClientRect(); return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null; };
  const byText = (re) => [...header.querySelectorAll('button')].find((b) => re.test(b.textContent.trim()));
  const score = header.querySelector('[data-score-box] [data-stat-value]');
  return {
    scoreBoxes: header.querySelectorAll('[data-score-box]').length,
    scoreText: score ? score.textContent : null,
    h2: box(header.querySelector('h2')),
    meta: box(header.querySelector('[data-use-case-meta]')),
    open: box(header.querySelector('[data-open-app]')),
    vibe: box(header.querySelector('[data-vibe-features]')),
    uninstall: box(byText(/Uninstall this use case/)),
    start: box(byText(/Start Use Case MVP/)),
    // sync home#6 4eea43b8a: the Implement header has no More menu; the last action is the visible Use case details button.
    more: box(byText(/^Use case details/)),
    value: box(header.querySelector('[data-value-estimate]')),
    // K24aa-01: at most one filled primary action in the header (same fill as Open App).
    filled: (() => { const bg = (el) => getComputedStyle(el).backgroundColor; const ref = header.querySelector('[data-open-app]'); return ref ? [...header.querySelectorAll('button, a[href]')].filter((el) => bg(el) === bg(ref)).length : 0; })(),
    // K24aa-02: tile labels never cut or break a word.
    labels: [...document.querySelectorAll('[data-asset-tile] [data-tile-label]')].map((el) => ({ text: el.textContent, cut: el.scrollWidth > el.clientWidth, lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)) })),
  };
});

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`built use case at ${width}x${height}: the score box, one left-aligned row Vibe, Uninstall, More under the name and above the value line`, async () => {
    const ui = await openUi('implement', { ...STUDIO_STATE, useCase: SCORED });
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height });
      await page.locator('header[data-pinned-name] [data-vibe-features]').waitFor({ timeout: 20000 });
      const f = await probe(page);
      assert.equal(f.scoreBoxes, 1, 'a) one [data-score-box] (the shared StatBox) in the header');
      assert.ok(f.scoreText && f.scoreText.includes('8.9'), `a) the score box shows the score, got ${f.scoreText}`);
      for (const [name, b] of [['Vibe', f.vibe], ['Uninstall', f.uninstall]]) {
        assert.ok(b, `${name} button exists`);
        assert.ok(b.top >= f.h2.bottom, `b) ${name} is below the name`);
        assert.ok(b.top >= f.meta.bottom, `b) ${name} is below the meta row`);
        if (f.value) assert.ok(b.top < f.value.top, `b) ${name} is above the value line`);
      }
      assert.ok(f.more, 'More exists');
      const tops = [f.open.top, f.vibe.top, f.uninstall.top, f.more.top];
      assert.ok(Math.max(...tops) - Math.min(...tops) <= 4, `c) one row, tops ${tops}`);
      assert.ok(f.open.left < f.vibe.left && f.vibe.left < f.uninstall.left && f.uninstall.left < f.more.left, 'c) order Open App, Vibe, Uninstall, More (value#11)');
      assert.ok(Math.abs(f.open.left - f.h2.left) <= 8, `d) left-aligned, first action ${f.open.left} h2 ${f.h2.left}`);
      assert.ok(f.vibe.left - f.open.right <= 16, 'e) gap Open App to Vibe');
      assert.ok(f.uninstall.left - f.vibe.right <= 16, `e) gap Vibe to Uninstall ${f.uninstall.left - f.vibe.right}`);
      assert.ok(f.more.left - f.uninstall.right <= 16, `e) gap Uninstall to More ${f.more.left - f.uninstall.right}`);
      assert.ok(f.filled <= 1, `K24aa-01: at most one filled primary button in the header, got ${f.filled}`);
      assert.ok(f.labels.length > 0, 'K24aa-02: tiles render labels');
      for (const l of f.labels) assert.ok(!l.cut && l.lines <= 1, `K24aa-02: tile label "${l.text}" is not cut or broken (${JSON.stringify(l)})`);
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}

test('not built: Start MVP sits below the name and the meta row, and More comes after it on the same row', async () => {
  const ui = await openUi('implement', { useCase: SCORED });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('header[data-pinned-name]').getByRole('button', { name: /Start Use Case MVP/ }).waitFor({ timeout: 20000 });
    const f = await probe(page);
    assert.ok(f.start.top >= f.h2.bottom && f.start.top >= f.meta.bottom, 'Start MVP is below the name and the meta row');
    assert.ok(f.more, 'More exists');
    assert.ok(f.start.left < f.more.left, 'More comes after Start MVP');
    assert.ok(Math.abs(f.start.top - f.more.top) <= 4, 'same row');
    assert.ok(Math.abs(f.start.left - f.h2.left) <= 8, 'left-aligned');
    assert.equal(f.scoreBoxes, 1);
  } finally {
    await ui.close();
  }
});

// REQ-752-c27 (Amr: "no value box"): the built use case header shows the score box only, never a value box.
test('built use case header has the score box and no value box', async () => {
  const ui = await openUi('implement', { ...STUDIO_STATE, useCase: SCORED });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('header[data-pinned-name] [data-vibe-features]').waitFor({ timeout: 20000 });
    const f = await page.evaluate(() => {
      const h = document.querySelector('header[data-pinned-name]');
      return { score: h.querySelectorAll('[data-score-box]').length, value: h.querySelectorAll('[data-value-box], [data-value-yearly]').length };
    });
    assert.equal(f.score, 1, 'one score box in the header');
    assert.equal(f.value, 0, 'no value box in the header');
  } finally {
    await ui.close();
  }
});
