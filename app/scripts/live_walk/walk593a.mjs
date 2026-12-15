// REQ-593a: opened as a non-owner (a second identity: WALK_TOKEN of that user), the run lists only what that user can read and offers Request Access on the tables the user cannot read; no read goes through the service principal.
// Usage: --session <run id> --unreadable <table the second identity cannot read> --readable <table it can read> [--asset <served index asset, e.g. index-XXXX.js>] [--viewport desktop|laptop].
// The product opens a "Permission Required" dialog (data-permission-dialog): the unreadable tables sit in its collapsed "Also request access on" groups (data-request-links), the button is "Request access" (data-request-access).
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-593a', title: 'Non-owner: only readable data listed, Request Access on the rest', needs: ['session', 'unreadable', 'readable'],
  // the 403 on the case-plan POST is what raises the dialog for a non-owner: it is recorded in the row as expectedBad, any other 4xx/5xx still fails the row
  expectedBad: { responses: [/^403 POST \/api\/inspire\/value\/case-plan$/], console: [/status of 403/] },
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    if (a.asset) c.ok((await page.evaluate(() => [...document.scripts].map((s) => s.src).join(' '))).includes(a.asset), `served script is not ${a.asset}: the installed build is not the one pinned`);
    // closed <details> hide their text from innerText: open every group first
    await page.evaluate(() => document.querySelectorAll('[data-permission-dialog] details, [data-request-links] details').forEach((d) => { d.open = true; }));
    const dialog = page.locator('[data-permission-dialog]');
    const scope = page.locator('body'); // the dialog (non-owner 403) and the warning banner's RequestAccessBar (results_json.data_access.tables_unreadable) both count
    const body = await page.locator('body').innerText();
    const asked = (await page.locator('[data-request-links] a, [data-request-row]').allInnerTexts().catch(() => [])).join('\n');
    if (a.out) writeFileSync(`${a.out}/dom_593a_${a.viewport || 'run'}_${Date.now()}.txt`, `DIALOG: ${(await dialog.count()) ? await dialog.first().innerText() : 'none'}\n---ASKED---\n${asked}\n---BODY---\n${body}\n`);
    c.ok(body.includes(a.readable), `readable table ${a.readable} is not listed`);
    c.ok((await scope.innerText()).includes(a.unreadable), `unreadable table ${a.unreadable} is not named`);
    c.ok(await scope.getByRole('button', { name: /^Request access$/i }).count() > 0, 'no Request Access button for the unreadable table');
    c.ok(!asked.includes(a.readable), `the readable table ${a.readable} is offered for Request Access`);
    const sample = await page.locator('[data-sample-row], [data-table-sample]').evaluateAll((l) => l.map((e) => e.innerText)).catch(() => []);
    c.ok(!sample.some((t) => t.includes(a.unreadable)), 'rows of the unreadable table are shown (read through the service principal)');
    return c.failures;
  },
};
main(spec, import.meta.url);
