// REQ-292: the Build MVP wizard's First run line (and the First run choice) must name the same records the Plan/scope text says the run trains on.
// Usage: --session <id> [--uc <title; default: first use case whose row says forecast>]. Steps the wizard to its last step (never starts a build), records every First run line per step.
import { checks, main } from './rowwalk.mjs';
export const FIRST_RUN_LINE = /First run[^\n]*/gi;
// The Review step lays a summary row out as label, newline, value ("First run\n88,382 records ..."); a line regex stops at the label.
export const reviewFirstRun = (text) => [...String(text).matchAll(/^First run[ \t]*\n+[ \t]*([^\n]+)/gim)].map((m) => `First run: ${m[1].trim()}`);
export const countsOf = (s) => (String(s).match(/\d[\d,]*(?=\s+(?:records?|rows?))/gi) || []).map((n) => Number(n.replace(/,/g, '')));
// Pure: lines per step -> failures. wizard = lines from the First run step/fold, plan = lines from the Version plan / scope text.
export function compare(wizard, plan) {
  const f = [];
  if (!wizard.length) f.push('no First run line in the wizard');
  if (!plan.length) f.push('no First run line in the Plan / scope text');
  const w = new Set(wizard.flatMap(countsOf)); const p = new Set(plan.flatMap(countsOf));
  if (w.size && p.size && ![...w].some((n) => p.has(n))) f.push(`wizard says ${[...w].join('/')} records, Plan says ${[...p].join('/')} records`);
  return f;
}
export const spec = {
  id: 'REQ-292-FIRSTRUN', title: 'Forecasting First run line equals the Plan scope text', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const dlg = page.locator('[role=dialog]').filter({ has: page.getByRole('button', { name: /^Next|All Good, Build it Now|checks and plan/i }) }).last();
    await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).first().waitFor({ timeout: 60000 });
    const rows = page.locator('div, li, article').filter({ has: page.getByRole('button', { name: /^(Re)?build MVP/i }) });
    if (!a.uc) { const q = page.getByPlaceholder(/Search use cases/); await q.fill(a.q || 'forecast'); await page.waitForTimeout(3000); }
    const titles = await page.getByRole('checkbox', { name: /^Select (?!all$)/ }).evaluateAll((es) => es.map((e) => e.getAttribute('aria-label').replace(/^Select /, '')));
    a.titles = titles;
    const uc = a.uc || titles[0];
    a.chosen = uc || '';
    if (!uc) throw new Error(`no use case matches the search among: ${titles.join(' | ')}`);
    const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /^(Re)?build MVP/i }) }).last();
    await row.getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    a.wizard = []; a.plan = []; a.steps = [];
    const final = dlg.getByRole('button', { name: /All Good, Build it Now/ });
    try {
    for (let k = 0; k < 30; k++) {
      await page.waitForTimeout(2500);
      const advRadio = dlg.getByRole('radio', { name: /Advanced MVP build settings/i }); // REQ-292: only the Advanced path shows the First run step
      if (await advRadio.count()) await advRadio.first().click({ timeout: 10000 }).catch(() => {});
      const adv = dlg.getByRole('button', { name: /Version plan, permission checks and cost hint|checks and plan/i }).first();
      if (await adv.count()) await adv.click({ timeout: 10000 }).catch(() => {});
      const text = await dlg.innerText(); a.lastText = text;
      a.steps.push(text.replace(/\n+/g, ' / ').slice(0, 1500));
      const isLast = await final.count();
      for (const m of text.match(FIRST_RUN_LINE) || []) (/Version|plan|Builds|Changes/i.test(text.split(m)[0].slice(-200)) && isLast ? a.plan : a.wizard).push(m);
      if (isLast) { a.planText = text; a.plan.push(...reviewFirstRun(text)); break; }
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click({ timeout: 10000 });
    }
    if (!a.plan.length && a.lastText) a.plan.push(...reviewFirstRun(a.lastText)); // the Review step is the last one even when its button label differs
    } catch (e) { a.err = String(e.message || e).split('\n').slice(0, 12).join(' | '); }
    const { writeFileSync, mkdirSync } = await import('node:fs'); mkdirSync(`${a.out}/shots`, { recursive: true });
    await page.screenshot({ path: `${a.out}/shots/REQ-292-wizard-last_${page.viewportSize().width}.png` }).catch(() => {});
    writeFileSync(`${a.out}/req292_${page.viewportSize().width}.json`, JSON.stringify({ chosen: a.chosen, titles, wizard: a.wizard, plan: a.plan, steps: a.steps, err: a.err || null }, null, 1));
    if (a.err) throw new Error(`wizard step failed after ${a.steps.length} steps: ${a.err}`);
  },
  async expect(page, a) {
    const c = checks();
    for (const m of compare(a.wizard || [], (a.plan?.length ? a.plan : (a.planText || '').match(FIRST_RUN_LINE) || []))) c.failures.push(m);
    return c.failures;
  },
};
main(spec, import.meta.url);
