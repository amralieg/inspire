// REQ-651: the value box Edit control is a visible labelled button (pencil icon + the word Edit) with text contrast >= 4.5:1.
// Usage: --session <run id whose use cases already hold a saved value>. Reads the first row with [data-value-edit]; records label, icon, size and contrast; one screenshot per viewport.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
// Pure: WCAG relative luminance and contrast ratio of two "rgb(r, g, b)" strings (alpha ignored).
const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (fg, bg) => { const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };
export const problemsOf = (s) => {
  const out = [];
  if (!s.found) return [`no use case row with a value box Edit control (rows seen: ${s.rows})`];
  if (!s.visible) out.push('Edit control is not visible');
  if (!/\bEdit\b/.test(s.text || '')) out.push(`Edit control has no visible word Edit (text=${JSON.stringify(s.text)})`);
  if (!s.hasIcon) out.push('Edit control has no pencil icon');
  if (!(s.ratio >= 4.5)) out.push(`Edit control contrast ${s.ratio} < 4.5 (fg=${s.fg} bg=${s.bg})`);
  return out;
};
export const spec = {
  id: 'REQ-651', title: 'Value box Edit control: visible label, icon, contrast >= 4.5', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const s = a.state = {};
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    s.rows = await page.getByRole('checkbox', { name: UC_SELECT }).count();
    const btn = page.locator('[data-value-edit]').first();
    s.found = (await btn.count()) > 0;
    if (!s.found) return;
    await btn.scrollIntoViewIfNeeded();
    s.visible = await btn.isVisible();
    const m = await btn.evaluate((e) => {
      let bg = 'rgba(0, 0, 0, 0)'; for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) { bg = c; break; } }
      return { text: e.innerText.trim(), hasIcon: !!e.querySelector('svg'), fg: getComputedStyle(e).color, bg };
    });
    Object.assign(s, m, { ratio: Math.round(contrast(m.fg, m.bg.startsWith('rgba(0, 0, 0, 0)') ? 'rgb(255, 255, 255)' : m.bg) * 100) / 100 });
    await btn.evaluate((e) => { e.style.outline = '2px solid #e11'; });
    await page.screenshot({ path: `${a.out}/shots/REQ-651_box_${page.viewportSize().width}.png` }).catch(() => {});
    console.log(`REQ651 ${JSON.stringify(s)}`);
  },
  async expect(page, a) { const c = checks(); for (const m of problemsOf(a.state || {})) c.ok(false, m); return c.failures; },
};
main(spec, import.meta.url);
