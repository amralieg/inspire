// REQ-1229 (hw05br4): an MVP App built after the viewer_gate fix answers GET /api/app 200 for a permitted viewer, never 403 "This App does not list the tables it reads".
// Usage: no needs. Run against an existing MVP App (WALK_APP); the page must also render its own text, not an error body.
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-1229-mvp', title: 'MVP App /api/app answers 200 for a permitted viewer', needs: [],
  route: () => '/',
  async steps(page) {
    this.res = await page.evaluate(async () => {
      const r = await fetch('/api/app', { headers: { accept: 'application/json' } });
      return { status: r.status, head: (await r.text()).slice(0, 200) };
    });
    this.text = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400);
  },
  async expect(page) {
    const c = checks();
    console.log('API_APP', this.res?.status, this.res?.head, 'PAGE', this.text);
    c.ok(this.res?.status === 200, `GET /api/app answered ${this.res?.status}: ${this.res?.head}`);
    c.ok(!/does not list the tables/i.test(`${this.res?.head} ${this.text}`), 'viewer_gate refusal text is shown');
    c.ok(this.text.length > 20, 'MVP page rendered no text');
    return c.failures;
  },
};
main(spec, import.meta.url);
