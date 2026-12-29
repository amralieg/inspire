import { checks, main, buildRoute, openFeatures } from './rowwalk.mjs';
export const VIBE = 'Add a plain note under each KPI that says what it counts';
const REBUILD_MS = Number(process.env.WALK_REBUILD_MS) || 2400000;
export const spec = {
  id: 'REQ-286', title: 'The vibe rebuild marks the KPI-note ask met and every KPI tile shows its plain note', needs: ['session', 'uc', 'mvp-app'],
  route: (a) => buildRoute(a),
  async steps(page, a) {
    await openFeatures(page);
    await page.locator('[data-vibe-box="mvp"] textarea').last().fill(VIBE);
    await page.getByRole('button', { name: 'Add vibe' }).first().click();
    await page.getByRole('button', { name: /^Rebuild with \d+ vibe/ }).first().click();
    await page.locator('[data-vibe-checklist]:not([data-checklist-live]) [data-requirement]').first().waitFor({ timeout: REBUILD_MS });
    a.kpiPage = await page.context().newPage();
    await a.kpiPage.goto(a['mvp-app'], { waitUntil: 'domcontentloaded', timeout: 60000 });
    await a.kpiPage.locator('.kpis .kpi').first().waitFor({ timeout: 30000 }).catch(() => {});
    await a.kpiPage.waitForTimeout(3000);
  },
  async expect(page, a) {
    const c = checks();
    const ask = page.locator('[data-vibe-checklist]:not([data-checklist-live]) [data-requirement]').filter({ hasText: VIBE });
    const asked = await ask.count();
    c.ok(asked > 0, 'the live vibe checklist does not list the KPI-note ask');
    if (asked) c.ok((await ask.first().getAttribute('data-requirement')) === 'met', `the live vibe checklist marks the KPI-note ask ${await ask.first().getAttribute('data-requirement')}, not met`);
    const app = a.kpiPage || page;
    const tiles = await app.locator('.kpis .kpi').count();
    c.ok(tiles > 1, `expected at least two KPI tiles, saw ${tiles}`);
    const notes = await app.locator('.kpis .kpi [data-kpi-note]').evaluateAll((l) => l.map((e) => e.innerText.trim()));
    c.ok(notes.length === tiles, `${notes.length} of ${tiles} KPI tiles show a note`);
    c.ok(notes.every(Boolean), 'a KPI note is empty');
    return c.failures;
  },
};
main(spec, import.meta.url);
