// REQ-562 (C26): once documents exist the row button, and the bulk bar for ticked rows, say "Update Strategy Docs"; a row without documents says "Strategy Docs".
// Usage: [--session <run id with saved documents>] [--database cat.schema] [--warehouse ID]. Without --session the walk lists the runs through the App (the walk identity's own token) and opens the first that has a "Docs made" row.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';

const ROW = '[data-use-case-row]';
// Pure: the label a row shows is "Update Strategy Docs" exactly when its "Docs made" marker is present.
export const rowLabelProblems = (rows) => rows.flatMap((r) => (r.docsMade && !/^Update Strategy Docs$/.test(r.label) ? [`row "${r.title}" has Docs made but its button says "${r.label}"`]
  : !r.docsMade && !/^Strategy Docs$/.test(r.label) ? [`row "${r.title}" has no documents but its button says "${r.label}"`] : []));

async function rowsOf(page) {
  return page.locator(ROW).evaluateAll((els) => els.map((e) => ({
    title: (e.querySelector('input[type=checkbox]')?.getAttribute('aria-label') || '').replace(/^Select /, ''),
    docsMade: !!e.querySelector('[data-docs-made]'),
    label: ([...e.querySelectorAll('button')].map((b) => b.textContent.trim()).find((t) => /Strategy Docs$/i.test(t)) || ''),
    more: !!e.querySelector('[data-row-more]'),
  })));
}

export const spec = {
  id: 'REQ-562', title: 'Docs button says Update Strategy Docs once documents exist (row and bulk bar)', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : '/'),
  async steps(page, a) {
    if (!a.session) {
      const q = new URLSearchParams({ inspire_database: a.database || '', warehouse_id: a.warehouse || '' });
      const r = await page.context().request.get(`${new URL(page.url()).origin}/api/inspire/sessions?${q}`);
      const body = await r.json().catch(() => ({}));
      a.tried = [];
      for (const s of (body.sessions || []).slice(0, 12)) {
        const id = s.session_id || s.id; if (!id) continue;
        await page.goto(`${new URL(page.url()).origin}/#/review/${id}`, { waitUntil: 'domcontentloaded' });
        await page.locator(ROW).first().waitFor({ timeout: 30000 }).catch(() => {});
        a.tried.push(id);
        if (await page.locator('[data-docs-made]').count()) { a.session = id; break; }
      }
    } else {
      await page.locator(ROW).first().waitFor({ timeout: 60000 });
    }
    if (!a.session) return;
    a.rows = await rowsOf(page);
    const made = page.locator(ROW).filter({ has: page.locator('[data-docs-made]') }).first();
    await made.getByRole('checkbox', { name: UC_SELECT }).check();
    await page.waitForTimeout(500);
    a.bulk = await page.getByRole('button', { name: /Strategy Docs for \d+/i }).first().textContent().catch(() => '');
  },
  async expect(page, a) {
    const c = checks();
    if (!a.session) { c.ok(false, `no run with documents among ${(a.tried || []).length} listed (Docs made marker absent)`); return c.failures; }
    c.ok((a.rows || []).some((r) => r.docsMade), 'no row shows Docs made');
    for (const p of rowLabelProblems(a.rows || [])) c.ok(false, p);
    c.ok(/^Update Strategy Docs for 1$/.test((a.bulk || '').trim()), `bulk bar says "${(a.bulk || '').trim()}" for a ticked row with documents`);
    return c.failures;
  },
};
main(spec, import.meta.url);
