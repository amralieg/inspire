// REQ-286: on the built MVP App rebuilt with the vibe "Add a plain note under each KPI that says what it counts", every KPI tile shows its plain note.
// Walk: on the build page press "Add or change features", add that vibe, press Rebuild, wait for the rebuild; then run this walk with APP set to the rebuilt MVP App URL.
import { checks, main } from './rowwalk.mjs';
export const VIBE = 'Add a plain note under each KPI that says what it counts';
export const spec = {
  id: 'REQ-286', title: 'Every KPI tile shows its plain note', needs: [],
  route: () => '/',
  async steps(page) { await page.locator('.kpis .kpi').first().waitFor({ timeout: 30000 }).catch(() => {}); await page.waitForTimeout(3000); },
  async expect(page) {
    const c = checks();
    const tiles = await page.locator('.kpis .kpi').count();
    c.ok(tiles > 1, `expected at least two KPI tiles, saw ${tiles}`);
    const notes = await page.locator('.kpis .kpi [data-kpi-note]').evaluateAll((l) => l.map((e) => e.innerText.trim()));
    c.ok(notes.length === tiles, `${notes.length} of ${tiles} KPI tiles show a note`);
    c.ok(notes.every(Boolean), 'a KPI note is empty');
    return c.failures;
  },
};
main(spec, import.meta.url);
