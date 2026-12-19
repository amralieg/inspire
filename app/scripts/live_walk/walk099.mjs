// REQ-099: every Save in the built MVP App shows a spinner / "Saving…" (aria-busy, data-saving) until the write answers.
// Usage: --session <run id> --focus <built use case id>. Opens the built MVP App from the Build page's Open App link, delays every write by 4 s, presses the first enabled Save control and reads its busy state.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-099', title: 'Save in the built MVP App shows a busy state until done', needs: ['session', 'focus'],
  route: (a) => `/#/build/${a.session}/${a.focus}`,
  async expect(page, a) {
    const c = checks();
    const open = page.getByRole('link', { name: /Open App/ }).or(page.getByRole('button', { name: /Open App/ })).first();
    if (!(await c.visible(open, 'no Open App on the Build page', 60000))) return c.failures;
    const href = await open.getAttribute('href').catch(() => null);
    const [popup] = await Promise.all([page.context().waitForEvent('page', { timeout: 20000 }).catch(() => null), href ? Promise.resolve() : open.click()]);
    const app = popup || page;
    if (href) await app.goto(href, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await app.waitForTimeout(6000);
    a.info = { appUrl: app.url().replace(/^(https:\/\/[^.]*).*/, '$1'), title: await app.title() };
    await app.route('**/*', async (r) => { if (!['GET', 'HEAD', 'OPTIONS'].includes(r.request().method())) await new Promise((x) => setTimeout(x, 4000)); await r.continue(); });
    await app.getByRole('button', { name: /^Screen$/ }).first().click({ timeout: 5000 }).catch(() => {});
    await app.waitForTimeout(4000);
    const tried = [];
    const tabs = await app.locator('[role=tab]').evaluateAll((l) => l.map((e) => (e.textContent || '').trim()).filter(Boolean).slice(0, 12));
    a.info.tabs = tabs;
    for (const t of ['', ...tabs]) {
      if (t) await app.getByText(t, { exact: true }).first().click({ timeout: 3000 }).catch(() => {});
      await app.waitForTimeout(1200);
      const save = app.locator('[data-money-save]:not([disabled]), button:not([disabled])').filter({ hasText: /^\s*Save/ }).first();
      await save.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
      if (!(await save.count())) { tried.push(`${t || 'home'}: no Save`); continue; }
      await save.click({ timeout: 5000 }).catch(() => {});
      await app.waitForTimeout(700);
      const busy = await save.evaluate((b) => ({ aria: b.getAttribute('aria-busy'), saving: b.hasAttribute('data-saving'), text: b.textContent.trim(), disabled: b.disabled })).catch(() => null)
        || await app.locator('[data-saving], [aria-busy=true]').count().then((n) => ({ other: n }));
      a.info.pressed = t || 'home'; a.info.busy = busy;
      c.ok(busy && (busy.aria === 'true' || busy.saving || /Saving/.test(busy.text || '') || busy.other > 0), `Save pressed on "${t || 'home'}" shows no busy state: ${JSON.stringify(busy)}`);
      await app.screenshot({ path: `${a.out}/shots/REQ-099_busy_${a.vp || 'x'}.png` }).catch(() => {});
      return c.failures;
    }
    c.ok(false, `no enabled Save control in the MVP App: ${tried.join('; ')} tabs=${tabs.join('|')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
