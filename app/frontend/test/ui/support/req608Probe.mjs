// REQ-608 acceptance rules as a helper: the ui-flow-review DOM probe (hiddenChoices B5, plainChoices B5, smallTargets I2, duplicates C2, primaries D3, footer F1, lowContrast I1)
// plus a blended-layer contrast reader. Self-contained: the probe script sits next to this file, no home-directory dependency.
import fs from 'node:fs';

const PROBE = fs.readFileSync(new URL('./req608Probe.probe.js', import.meta.url), 'utf8');
export const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
// The probe paints a translucent background over white; this reads the same text/background pairs with every layer blended (gradient fills are skipped).
export const contrast = (page) => page.evaluate(() => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const under = (el) => { const layers = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; } let out = [255, 255, 255]; for (const c of layers.reverse()) out = out.map((v, i) => c[i] * c[3] + v * (1 - c[3])); return out; };
  const bad = [];
  for (const el of document.querySelectorAll('p, span, label, td, th, a, button, li, h1, h2, h3, h4, summary')) {
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    if (!r.width || !r.height || s.visibility === 'hidden' || !el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const bg = under(el); const fg = rgba(s.color);
    if (!bg || fg[3] === 0) continue;
    const f = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
    const [a, b] = [lum(f), lum(bg)]; const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)} ${el.innerText.trim().slice(0, 40)}`);
  }
  return bad;
});

// Acceptance of a screen: 0 hidden 2-6 option choices, 0 plain choices (icon + 56 px cards), 0 targets under 24 px, 0 low-contrast text. Returns the probe for extra asserts.
export async function assertClean(page, assert, { allowHidden = [] } = {}) {
  const p = await probe(page);
  assert.deepEqual(p.hiddenChoices.filter((h) => !allowHidden.some((re) => re.test(h))), []);
  assert.deepEqual(p.plainChoices, []);
  assert.deepEqual(p.smallTargets, []);
  assert.deepEqual(await contrast(page), []);
  return p;
}
