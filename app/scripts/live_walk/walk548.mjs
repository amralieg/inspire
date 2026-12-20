// REQ-548: the installed App's dark theme follows the measured Omnigent surfaces (tokens within deltaE 3, background lighter than #1c1c1e, border 3:1 on the background).
// Usage: no arguments beyond the App (walk base). Records the served asset hashes so the build can be matched.
import { checks, main } from './rowwalk.mjs';
export const OMNIGENT = { 't-bg': '#232327', 't-panel': '#1e1e22', 't-surface': '#2a2a2f', 't-text-primary': '#f5f5f4', 't-text-secondary': '#a3a2a8' };
const lin = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
function lab(h) {
  const [r, g, b] = rgb(h).map(lin);
  const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883];
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = xyz.map(f);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export const deltaE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
export const spec = {
  id: 'REQ-548', title: 'Dark theme follows the Omnigent surfaces', needs: [],
  route: () => '/#/home',
  async steps(page) {
    // walklib's init script sets light on every load; an init script added later runs after it.
    await page.addInitScript(() => { try { localStorage.setItem('inspire_theme', 'dark'); } catch (e) { /* storage blocked */ } });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4000);
  },
  async expect(page) {
    const c = checks();
    const info = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      const t = {}; for (const k of ['t-bg', 't-panel', 't-surface', 't-border', 't-text-primary', 't-text-secondary']) t[k] = cs.getPropertyValue('--' + k).trim();
      const bg = getComputedStyle(document.body).backgroundColor;
      const assets = [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop());
      return { cls: document.documentElement.className, t, bg, assets };
    });
    console.log('ASSETS ' + info.assets.join(','));
    console.log('TOKENS ' + JSON.stringify(info.t) + ' BODYBG ' + info.bg + ' CLASS ' + info.cls);
    c.ok(/\bdark\b/.test(info.cls), `html class "${info.cls}" is not dark`);
    for (const [k, want] of Object.entries(OMNIGENT)) {
      const v = info.t[k];
      if (!c.ok(/^#[0-9a-fA-F]{6}$/.test(v || ''), `${k} is "${v}", not a hex`)) continue;
      c.ok(deltaE(v, want) <= 3, `${k} ${v} vs Omnigent ${want}: deltaE ${deltaE(v, want).toFixed(1)}`);
    }
    const m = /rgb\((\d+), (\d+), (\d+)/.exec(info.bg);
    if (c.ok(!!m, `body background "${info.bg}" not rgb`)) { const hex = '#' + [1, 2, 3].map((i) => (+m[i]).toString(16).padStart(2, '0')).join(''); c.ok(lum(hex) > lum('#1c1c1e'), `body background ${hex} is not lighter than #1c1c1e`); }
    if (info.t['t-border'] && info.t['t-bg']) { const a = lum(info.t['t-border']) + 0.05, b = lum(info.t['t-bg']) + 0.05; c.ok(Math.max(a, b) / Math.min(a, b) >= 3, 'border vs background contrast below 3:1'); }
    return c.failures;
  },
};
main(spec, import.meta.url);
