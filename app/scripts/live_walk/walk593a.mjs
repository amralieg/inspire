// REQ-593a: opened as a non-owner (a second identity: WALK_TOKEN of that user), the run lists only what that user can read and offers Request Access on the tables the user cannot read; no read goes through the service principal.
// Usage: --session <run id> --unreadable <table the second identity cannot read> --readable <table it can read>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-593a', title: 'Non-owner: only readable data listed, Request Access on the rest', needs: ['session', 'unreadable', 'readable'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const body = await page.locator('body').innerText();
    c.ok(body.includes(a.readable), `readable table ${a.readable} is not listed`);
    c.ok(body.includes(a.unreadable), `unreadable table ${a.unreadable} is not named`);
    c.ok(await page.getByRole('button', { name: /^Request Access$/ }).count() > 0, 'no Request Access button for the unreadable table');
    const sample = await page.locator('[data-sample-row], [data-table-sample]').evaluateAll((l) => l.map((e) => e.innerText)).catch(() => []);
    c.ok(!sample.some((t) => t.includes(a.unreadable)), 'rows of the unreadable table are shown (read through the service principal)');
    return c.failures;
  },
};
main(spec, import.meta.url);
