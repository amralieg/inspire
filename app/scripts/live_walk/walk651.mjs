// REQ-651: the value box Edit control is a visible labelled button with contrast >= 4.5:1 (Amr: "the edit button on value box is hardly noticeable").
// Read only. Usage: --session <session id>. REQ-770 made it the use case name's Edit pencil (icon, aria-label "Edit value"); the walk checks it is visible, labelled, at least 24px, and its colour contrasts 4.5:1 with its background.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-651', title: 'Value box Edit control is visible, labelled and high contrast', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const edit = page.locator('[data-value-edit]').first();
    await edit.waitFor({ state: 'visible', timeout: 30000 });
    a.edit = await edit.evaluate((e) => {
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const rgba = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const fg = rgba(getComputedStyle(e.querySelector('svg') || e).color || getComputedStyle(e).color);
      let bg = [255, 255, 255]; for (let n = e; n; n = n.parentElement) { const v = rgba(getComputedStyle(n).backgroundColor); if (v.length >= 3 && (v[3] === undefined || v[3] > 0.9)) { bg = v.slice(0, 3); break; } }
      const l1 = lum(fg.slice(0, 3)), l2 = lum(bg); const r = e.getBoundingClientRect();
      return { label: e.getAttribute('aria-label') || e.innerText.trim(), w: r.width, h: r.height, contrast: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), shown: !!e.offsetParent };
    });
  },
  async expect(page, a) {
    const c = checks(); const e = a.edit || {};
    c.ok(e.shown, 'the Edit control is not displayed');
    c.ok(/edit/i.test(e.label || ''), `the Edit control has no Edit label: ${JSON.stringify(e)}`);
    c.ok(e.h >= 24 && e.w >= 24, `the Edit control is ${Math.round(e.w)}x${Math.round(e.h)}px, want at least 24px (REQ-770 sized it as the use case name's Edit)`);
    c.ok(e.contrast >= 4.5, `the Edit control contrast is ${(e.contrast || 0).toFixed(2)}:1, want >= 4.5`);
    return c.failures;
  },
};
main(spec, import.meta.url);
