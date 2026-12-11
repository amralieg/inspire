// c24 REQ-548 (Amr: "the dark theme is too dark, can you make like omnigent theme here?"): neutral dark-grey backdrop, no purple tint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const lum = ([r, g, b]) => { const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

// Resolve CSS colours of any syntax to rgb through a canvas pixel.
async function readTheme(page, dark) {
  await page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark);
  // Wait for the body background/color transition to finish: one frame so the transition starts, then every running animation.
  await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))));
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
  return page.evaluate((isDark) => {
    document.documentElement.classList.toggle('dark', isDark);
    const cs = getComputedStyle(document.documentElement);
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgb = (css) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const v = (n) => rgb(cs.getPropertyValue(n).trim());
    return { body: rgb(getComputedStyle(document.body).backgroundColor), bg: v('--t-bg'), panel: v('--t-panel'), surface: v('--t-surface'), border: v('--t-border'), primary: v('--t-text-primary'), secondary: v('--t-text-secondary'), accent: cs.getPropertyValue('--t-primary').trim() };
  }, dark);
}

test('T-G-08 dark backdrop is grey, not near-black (lighter than #1c1c1e), surfaces lighter, borders lighter still, AA text; light unchanged', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: REVIEW_SESSIONS, results: REVIEW_RESULTS }, '');
  try {
    const light = await readTheme(ui.page, false);
    const dark = await readTheme(ui.page, true);
    const OLD_TOO_DARK = [0x1c, 0x1c, 0x1e]; // #1c1c1e, the value Amr called too dark (REQ-548)
    assert.ok(lum(dark.body) > lum(OLD_TOO_DARK), `body ${dark.body} lighter than #1c1c1e`);
    assert.ok(lum(dark.bg) > lum(OLD_TOO_DARK), `--t-bg ${dark.bg} lighter than #1c1c1e`);
    for (const [n, c] of [['bg', dark.bg], ['panel', dark.panel], ['surface', dark.surface]]) assert.ok(lum(c) >= lum(OLD_TOO_DARK), `--t-${n} ${c} not darker than #1c1c1e`);
    assert.ok(ratio(dark.primary, dark.bg) >= 4.5, 'text on bg >= 4.5');
    assert.ok(ratio(dark.border, dark.bg) >= 3.0, `border ${dark.border} on bg ${dark.bg} >= 3:1`);
    assert.deepEqual(dark.body, dark.bg);
    assert.ok(lum(dark.surface) > lum(dark.bg), `surface ${dark.surface} lighter than ${dark.bg}`);
    assert.ok(lum(dark.border) > lum(dark.surface), `border ${dark.border} lighter than surface ${dark.surface}`);
    assert.ok(ratio(dark.primary, dark.surface) >= 4.5, 'primary text on surface');
    assert.ok(ratio(dark.secondary, dark.surface) >= 4.5, 'secondary text on surface');
    assert.equal(dark.accent, '#FF4A33');
    assert.deepEqual(light.bg, [247, 247, 248]);
    assert.deepEqual(light.body, light.bg);
    assert.ok(lum(light.bg) > 0.9, 'light backdrop still light');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
