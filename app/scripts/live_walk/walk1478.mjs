// REQ-1478: no run starts without a business name. Walks the Start wizard of an installed build:
// (1) the Business Name field is empty and the wizard does not move on; (2) a whitespace-only name is treated as empty (no job starts);
// (3) POST /api/run with an empty, blank or null name answers 400 "Business Name is required" (no run id); (4) a typed name is accepted past the name step.
// No job is started by this walk: every launch attempt below is refused before any job exists.
import { checks, main } from './rowwalk.mjs';

const REFUSAL = /Business Name is required/i;

export const spec = {
  id: 'REQ-1478', title: 'No run starts without a business name', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.runPosts = [];
    page.on('response', (r) => { const q = r.request(); if (q.method() === 'POST' && new URL(r.url()).pathname === '/api/run') a.runPosts.push(r.status()); });
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    const name = page.getByLabel('Business Name', { exact: true });
    await name.waitFor({ state: 'visible', timeout: 20000 });
    a.emptyValue = await name.inputValue();
    const next = page.getByRole('button', { name: 'Next', exact: true });
    a.nextEmpty = await next.isDisabled().catch(() => null);
    await name.fill('   ');
    await page.waitForTimeout(500);
    a.nextBlank = await next.isDisabled().catch(() => null);
    await next.click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(1500);
    a.stillOnNameStep = await name.isVisible().catch(() => false);
    a.alertBlank = (await page.locator('[role=alert],[data-launch-block],[role=status]').allInnerTexts().catch(() => [])).join(' | ');
    // the server refuses each of these before any job starts
    a.api = await page.evaluate(async () => {
      const out = [];
      for (const body of [{}, { params: { '00_business_name': '' } }, { params: { '00_business_name': '   ' } }, { params: { '00_business_name': null } }]) {
        const r = await fetch('/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const t = await r.text();
        out.push({ status: r.status, text: t.slice(0, 200) });
      }
      return out;
    });
    await name.fill('Walk Business');
    await page.waitForTimeout(500);
    a.nextTyped = await next.isDisabled().catch(() => null);
  },
  expectedBad: ['400 POST /api/run', '400 POST /api/run', '400 POST /api/run', '400 POST /api/run'],
  async expect(page, a) {
    const c = checks();
    c.ok(a.emptyValue === '', `the Business Name field is not empty at the start: ${JSON.stringify(a.emptyValue)}`);
    c.ok(a.stillOnNameStep, `the wizard moved past the name step with a blank name; alerts: ${a.alertBlank}`);
    c.ok(a.nextTyped === false, 'Next is not available once a name is typed');
    for (const [i, r] of (a.api || []).entries()) {
      c.ok(r.status === 400 && REFUSAL.test(r.text), `API probe ${i} answered ${r.status} ${r.text}, not a 400 Business Name is required`);
    }
    c.ok(!(a.runPosts || []).some((s) => s < 400), `a run was accepted: POST /api/run statuses ${JSON.stringify(a.runPosts)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
