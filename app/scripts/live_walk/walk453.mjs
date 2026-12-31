// REQ-453: in the use case reader the rename pencil sits right after the use case name (within 16 px) and the value box and badge cover neither the pencil nor any text.
// Usage: --session <finished or running run id that lists use cases> [--uc <use case title; default the first row>].
import { checks, main } from './rowwalk.mjs';
export const GAP_LIMIT = 16;
export const spec = {
  id: 'REQ-453', title: 'Rename pencil right after the name; value box overlaps nothing', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const row = a.uc ? page.locator('[data-use-case-row]').filter({ hasText: a.uc }).first() : page.locator('[data-use-case-row]').first();
    await row.waitFor({ timeout: 60000 });
    await row.locator('[data-row-name]').click();
    await page.locator('[data-review-reader]').waitFor({ timeout: 20000 });
    await page.locator('[data-review-reader] [data-value-yearly]').first().waitFor({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1500);
  },
  async expect(page) {
    const c = checks();
    const card = page.locator('[data-review-reader]');
    if (!(await c.visible(card, 'reader [data-review-reader] not open'))) return c.failures;
    const m = await card.evaluate((root) => {
      const rectOf = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
      const h3 = root.querySelector('h3'); const pencil = root.querySelector('button[aria-label^="Rename"]'); const box = root.querySelector('[data-value-yearly]');
      if (!h3 || !pencil) return { missing: `${h3 ? '' : 'name h3 '}${pencil ? '' : 'rename pencil'}`.trim() };
      const range = document.createRange(); range.selectNodeContents(h3);
      const last = [...range.getClientRects()].sort((x, y) => x.bottom - y.bottom || x.right - y.right).at(-1);
      const header = h3.closest('[role="button"]') || root;
      const texts = box ? [...header.querySelectorAll('h3, p, span, bdi, div')].filter((el) => !box.contains(el) && el.children.length === 0 && el.textContent.trim()).map(rectOf) : [];
      const parts = box ? [box, ...box.querySelectorAll('[data-value-tag], [data-value-edit], [data-value-verb], [data-value-amount]')].map(rectOf) : [];
      return { nameEnd: last.right, pencil: rectOf(pencil), parts, texts, hasBox: !!box };
    });
    if (m.missing) { c.ok(false, `missing: ${m.missing}`); return c.failures; }
    const gap = m.pencil.l - m.nameEnd;
    c.ok(gap >= -1 && gap <= GAP_LIMIT, `the pencil starts ${gap.toFixed(1)}px after the name (limit ${GAP_LIMIT})`);
    c.ok(m.hasBox, 'no value box [data-value-yearly] in the reader');
    const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    c.ok(!m.parts.some((p) => hit(p, m.pencil)), 'the value box covers the pencil');
    c.ok(!m.parts.some((p) => m.texts.some((t) => hit(p, t))), 'the value box covers text');
    return c.failures;
  },
};
main(spec, import.meta.url);
