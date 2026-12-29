// REQ-118: on a finished Discover session, Build MVP of the named use case completes and the App exists, with no "Readiness failed".
// Usage: --session <finished Discover run id> [--uc "Follow up with first-time buyers"] [--build-min 40]. Starts a real build: the coordinator dispatches it.
import { main } from './rowwalk.mjs';
import { openMvpWizard, walkMvpPages, clean } from './walknw.mjs';
import { plural } from '../../frontend/src/lib/plural.js';
export const spec = {
  id: 'REQ-118', title: 'Build MVP N03-U03 completes, the App exists, no Readiness failed', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    a.uc ||= 'Follow up with first-time buyers';
    const d = await openMvpWizard(page, a);
    const seen = await walkMvpPages(page, d);
    const fin = page.getByRole('button', { name: /All Good, Build it Now/ }).first();
    await fin.waitFor({ state: 'visible', timeout: 120000 });
    for (let k = 0; k < 40 && (await fin.isDisabled().catch(() => false)); k++) await page.waitForTimeout(3000);
    await fin.click({ timeout: 120000 });
    await page.goto(new URL(page.url()).origin + `/#/build/${a.session}`, { waitUntil: 'domcontentloaded' });
    const end = Date.now() + (Number(a['build-min']) || 40) * 60000; let body = '';
    while (Date.now() < end) {
      body = clean(await page.locator('body').innerText().catch(() => ''));
      if (/Readiness failed/i.test(body) || (await page.locator('[data-asset-tile="app"] a').count())) break;
      await page.waitForTimeout(15000);
    }
    a.facts = { pages: seen.pages.length, body, appLink: await page.locator('[data-asset-tile="app"] a').count(), alerts: await page.locator('[role=alert]').count() };
  },
  async expect(_p, a) {
    const f = a.facts || { pages: 0, body: '', appLink: 0, alerts: 0 }; const out = [];
    if (!f.pages) out.push('the Build MVP wizard showed no page');
    if (/Readiness failed/i.test(f.body)) out.push('Readiness failed is shown');
    if (!f.appLink) out.push('the build finished without an App link (App does not exist or build did not complete)');
    if (f.alerts) out.push(`build page shows ${plural(f.alerts, "error alert")}`);
    return out;
  },
};
main(spec, import.meta.url);
