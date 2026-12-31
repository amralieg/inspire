import { a, APP, blocked, verdict, appGet, reviewPage, useCase, runSteps } from './batchlib.mjs';
import { judge1533 } from './walknew2.mjs';

export const STEPS = [{
  req: 'REQ-1533', vps: ['desktop'],
  fn: async ({ page }) => {
    if (!a.session) return blocked('--session <a run NOT owned by the walk user> is required');
    if (!a.owner) return blocked('--owner <email of the person who launched that session> is required');
    const me = (await appGet(APP, '/api/me')).json?.person?.username || '';
    const seen = []; page.on('response', (r) => { if (/value\/case-plan/.test(r.url())) seen.push(`${r.request().method()} ${r.status()}`); });
    await reviewPage(page); await useCase(page);
    const d = page.locator('[role=dialog]');
    const boxes = page.locator('[data-value-box-state="estimated"]');
    const total = await boxes.count(); let n = 0;
    for (let i = 0; i < Math.min(total, 6) && !seen.length; i += 1) {
      const box = boxes.nth(i);
      await box.scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(500);
      const b = box.getByRole('button', { name: /edit|calculate/i }).first();
      n += 1;
      await ((await b.count()) ? b : box).click({ timeout: 10000 }).catch(() => {});
      await d.first().waitFor({ timeout: 15000 }).catch(() => {}); await page.waitForTimeout(15000);
      if (!seen.length && (await d.count())) { await d.getByRole('button', { name: /^Recalculate/ }).first().click({ timeout: 10000 }).catch(() => {}); await page.waitForTimeout(15000); }
      if (!seen.length && (await d.count()) === 0) { await page.waitForTimeout(1000); } else break;
    }
    const f = { owner: a.owner, me, seen, dialogs: await d.count(), text: await d.first().innerText().catch(() => ''), alerts: await d.locator('[role=alert]').count() };
    return verdict({ failures: judge1533(f) }, `session owned by ${a.owner}, walk user ${me}: case-plan ${seen.join(', ')}, plan shown (${n} provisional value boxes tried)`);
  },
}];

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  await runSteps(STEPS, { name: 'req1533b' });
}
