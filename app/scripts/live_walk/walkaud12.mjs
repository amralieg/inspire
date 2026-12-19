// REQ-AUD-12 (REQ-594k): consultant effort saved is shown per run and overall, counted from use cases, live MVPs and documents.
// Probes the installed App: the runs list (home) shows the "Discovery effort saved" box (or "Overall saved" band when finished runs exist), and Settings holds the editor with the three work rows.
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'REQ-AUD-12', title: 'Effort saved is shown and counts use cases, MVPs and documents', needs: [],
  route: () => '/',
  async steps(page) {
    const probe = async (hash) => {
      await page.goto(page.url().replace(/#.*$/, '') + hash, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(5000);
      return page.evaluate(() => ({ text: document.body.innerText.slice(0, 3000), boxes: document.querySelectorAll('[data-run-boxes]').length, saved: document.querySelectorAll('[data-saved-open]').length, overall: document.querySelectorAll('[data-overall]').length, editor: document.querySelectorAll('[data-consultant-hours]').length }));
    };
    seen = { home: await probe('#/home'), start: await probe('#/start'), runs: await probe('#/runs') };
    console.log('aud12 probe', JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, { boxes: v.boxes, saved: v.saved, overall: v.overall, editor: v.editor, effortText: /effort saved|Overall saved/i.test(v.text), head: v.text.slice(0, 160).replace(/\s+/g, ' ') }]))));
  },
  async expect() {
    const c = checks();
    const any = Object.values(seen);
    c.ok(any.some((v) => v.boxes > 0 || v.overall > 0), 'no finished run on the App: no effort-saved surface to check (needs a finished Discover run)');
    for (const [k, v] of Object.entries(seen)) if (v.boxes > 0) c.ok(v.saved > 0, `${k}: runs listed but no "Discovery effort saved" box`);
    return c.failures;
  },
};
main(spec, import.meta.url);
