// REQ-255: a forecast whose source has too few distinct dates (17 against a 60 minimum) is refused up front in the Build MVP wizard: both numbers, "Build is blocked",
// the way forward, never "you can still go on", and the final Build button is not available.
// Usage: --session <id> [--uc <title; default: first use case whose row says forecast>]. Never starts a build.
import { checks, main } from './rowwalk.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

// Pure: the wizard text -> failures. n = distinct dates the fixture has, min = the minimum the use case needs.
export function refusalFailures(text, { dates = 17, min = 60 } = {}) {
  const f = [];
  const t = String(text || '');
  if (!new RegExp(`${dates} distinct dates`).test(t)) f.push(`refusal does not name ${dates} distinct dates`);
  if (!new RegExp(`at least ${min}`).test(t)) f.push(`refusal does not name the minimum (at least ${min})`);
  if (!/Build is blocked|cannot be built/i.test(t)) f.push('refusal does not say Build is blocked');
  if (!/coarser period|more history/.test(t)) f.push('refusal does not name the way forward (coarser period / more history)');
  if (/you can still go on/i.test(t)) f.push('refusal still says "you can still go on"');
  return f;
}

// Pure: the opened wizard's first screen -> true when the use case's technique is forecasting (the row the REQ-255 refusal applies to).
// m255r7 took titles[0] of the "forecast" search, an Optimization use case, so no refusal could ever show.
export function isForecastUseCase(text) { return /Technique\s*\/?\s*Forecast/i.test(String(text || '')); }

export const spec = {
  id: 'REQ-255', title: 'Forecast below the data minimum is refused up front and Build is blocked', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const dlg = page.locator('[role=dialog]').filter({ has: page.getByRole('button', { name: /^Next|All Good, Build it Now|checks and plan/i }) }).last();
    await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).first().waitFor({ timeout: 60000 });
    if (!a.uc) { const q = page.getByPlaceholder(/Search use cases/); await q.fill(a.q || 'forecast'); await page.waitForTimeout(3000); }
    const titles = await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).evaluateAll((es) => es.map((e) => e.getAttribute('aria-label').replace(/^Select /, '')));
    const cands = a.uc ? [a.uc] : titles;
    if (!cands.length) throw new Error(`no use case matches the search among: ${titles.join(' | ')}`);
    a.chosen = '';
    for (const uc of cands) {
      const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /^(Re)?build MVP/i }) }).last();
      await row.getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
      await dlg.waitFor({ state: 'visible', timeout: 30000 });
      if (a.uc || isForecastUseCase(await dlg.innerText())) { a.chosen = uc; break; }
      await page.keyboard.press('Escape'); await dlg.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
    }
    if (!a.chosen) throw new Error(`no forecast use case among: ${titles.join(' | ')}`);
    a.steps = []; a.refusalSeen = ''; a.buildOffered = false;
    const final = dlg.getByRole('button', { name: /All Good, Build it Now/ });
    for (let k = 0; k < 30; k++) {
      await page.waitForTimeout(2500);
      const advRadio = dlg.getByRole('radio', { name: /Advanced MVP build settings/i });
      if (await advRadio.count()) await advRadio.first().click({ timeout: 10000 }).catch(() => {});
      const text = await dlg.innerText(); a.lastText = text;
      a.steps.push(text.replace(/\n+/g, ' / ').slice(0, 1500));
      if (/distinct dates/.test(text) && !a.refusalSeen) { a.refusalSeen = text; await page.screenshot({ path: `${a.out}/shots/REQ-255-refusal_${page.viewportSize().width}.png` }).catch(() => {}); }
      if (await final.count()) { a.buildOffered = !(await final.first().isDisabled().catch(() => false)); break; }
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count()) || (await n.first().isDisabled().catch(() => false))) break; // Next stays disabled: the refusal blocks the wizard
      await n.first().click({ timeout: 10000 });
    }
    mkdirSync(`${a.out}/shots`, { recursive: true });
    writeFileSync(`${a.out}/req255_${page.viewportSize().width}.json`, JSON.stringify({ chosen: a.chosen, refusal: a.refusalSeen.slice(0, 1500), buildOffered: a.buildOffered, steps: a.steps }, null, 1));
  },
  async expect(page, a) {
    const c = checks();
    if (!a.refusalSeen) c.failures.push(`no refusal text with "distinct dates" on any of ${a.steps?.length || 0} wizard steps`);
    else for (const m of refusalFailures(a.refusalSeen, { dates: Number(a.dates || 17), min: Number(a.min || 60) })) c.failures.push(m);
    if (a.buildOffered) c.failures.push('the final Build button is enabled below the data minimum');
    return c.failures;
  },
};
main(spec, import.meta.url);
