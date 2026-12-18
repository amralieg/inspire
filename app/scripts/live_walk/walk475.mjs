// REQ-475 live walk: the Value dialog shows a formula line for every value driver page, and the no-chat-model notice (when the workspace has no model) uses the current wording.
// Usage: --session <run id> [--uc <use case title; default the first use case>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const STALE = /No chat model endpoint is ready/;
export const NO_MODEL = /No AI model planned this value \(No chat model is ready in this workspace, as a serving endpoint or through the AI Gateway\.\)/;
// The value box's button names are "+ Calculate value at stake" (a leading +) or an icon-labelled Edit, so a ^Calculate name regex never matches: use the data attributes ValueBox renders.
export const VALUE_OPEN = '[data-value-calculate], [data-value-edit]';
const flat = (s) => String(s).replace(/\s+/g, ' ').trim();
export const spec = {
  id: 'REQ-475-FORMULA', title: 'Value dialog: formula line per driver, no-chat-model wording', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const uc = a.uc ? page.getByText(a.uc, { exact: true }).first() : page.getByRole('checkbox', { name: UC_SELECT }).first().locator('xpath=ancestor::*[self::tr or @role="row" or self::li][1]');
    await uc.click({ timeout: 20000 }).catch(() => {});
    const row = page.getByRole('checkbox', { name: UC_SELECT }).first().locator('xpath=ancestor::*[self::tr or @role="row" or self::li or self::article][1]');
    const open = (await row.locator(VALUE_OPEN).count()) ? row.locator(VALUE_OPEN) : page.locator(VALUE_OPEN);
    await open.first().click({ timeout: 20000 });
    await page.locator('[role=dialog]').waitFor({ timeout: 20000 });
    // a valued row offers Edit, whose panel opens first; Recalculate there opens the wizard
    const rc = page.locator('[role=dialog]').getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(2000); }
    const d = page.locator('[role=dialog]');
    a.seen = { pages: [], lines: {}, notice: '' };
    for (let i = 0; i < 14; i += 1) {
      await d.locator('[data-wizard-page], [role=alert]').first().waitFor({ timeout: 30000 }).catch(() => {});
      const n = d.locator('[data-fallback-notice]');
      if (!a.seen.notice && (await n.count())) a.seen.notice = flat(await n.first().innerText());
      const id = await d.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null);
      if (id && !a.seen.pages.includes(id)) a.seen.pages.push(id);
      if (id && id.startsWith('driver:')) {
        await d.locator('[data-preview-state="ready"]').waitFor({ timeout: 20000 }).catch(() => {});
        const l = d.locator('[data-formula-line]');
        a.seen.lines[id] = (await l.count()) ? flat(await l.first().innerText()) : '';
      }
      const next = d.getByRole('button', { name: /^Next/ }).first();
      if (!(await next.count()) || !(await next.isEnabled().catch(() => false))) break;
      await next.click();
      await page.waitForFunction((p) => { const e = document.querySelector('[role=dialog] [data-wizard-page]'); return document.querySelector('[role=dialog] [role=alert]') || (e && e.getAttribute('data-wizard-page') !== p); }, id, { timeout: 15000 }).catch(() => {});
    }
  },
  async expect(page, a) {
    const c = checks(); const s = a.seen || { pages: [], lines: {}, notice: '' };
    console.log('REQ475 pages', JSON.stringify(s.pages), 'lines', JSON.stringify(s.lines), 'notice', JSON.stringify(s.notice));
    const drivers = Object.keys(s.lines);
    c.ok(drivers.length > 0, `no driver page reached (pages: ${s.pages.join(', ')})`);
    for (const id of drivers) c.ok(/=/.test(s.lines[id]) && !/NaN|undefined/.test(s.lines[id]), `no formula line on ${id}: "${s.lines[id]}"`);
    c.ok(!STALE.test(s.notice), `stale no-chat-model wording shown: "${s.notice}"`);
    if (s.notice) c.ok(NO_MODEL.test(s.notice) || /could not read the data/.test(s.notice), `notice wording not the current one: "${s.notice}"`);
    return c.failures;
  },
};
main(spec, import.meta.url);
