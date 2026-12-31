// REQ-665 on the demo run: open Strategy Docs from a use case row, pick each kind, step Next/Generate, and require a file download. Also looks for a Report issue control.
import { checks, main } from './rowwalk.mjs';
const KINDS = [/PDF brief/, /PowerPoint/, /Excel/, /Word/, /Infographic/];
let got = {}; let seen = [];
export const spec = {
  id: 'C104W12-DOCS', title: 'Strategy Docs files download from the wizard', needs: [],
  route: () => '/#/demo/kinds-retail/review',
  async steps(page) {
    await page.waitForTimeout(6000);
    const issue = await page.getByRole('button', { name: /report (an )?issue|report a problem|feedback/i }).count();
    console.log('ROW619 report-issue controls', issue);
    for (const kind of KINDS) {
      await page.getByRole('button', { name: /Strategy Docs/i }).first().click({ timeout: 8000 });
      await page.waitForTimeout(1200);
      await page.getByText(kind).first().click({ timeout: 8000 });
      const log = [];
      for (let i = 0; i < 6; i++) {
        const dl = page.waitForEvent('download', { timeout: 6000 }).catch(() => null);
        const btns = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => !b.disabled).map((b) => b.innerText.trim()).filter(Boolean).slice(-8));
        log.push(btns.join('/'));
        const go = page.getByRole('button', { name: /^(Next|Generate|Create|Download|Build)/i }).last();
        if (!(await go.count())) break;
        await go.click().catch(() => {});
        const d = await dl;
        if (d) { got[String(kind)] = d.suggestedFilename(); break; }
      }
      seen.push(`${kind} steps=${log.join(' > ').slice(0, 400)}`);
      console.log('ROW665', String(kind), got[String(kind)] || 'NO DOWNLOAD', seen[seen.length - 1]);
      await page.getByRole('button', { name: /Cancel|Close|Done/ }).first().click({ timeout: 2000 }).catch(() => page.keyboard.press('Escape'));
      await page.waitForTimeout(800);
    }
  },
  async expect() { const c = checks(); for (const k of KINDS) c.ok(got[String(k)], `no download for ${k}`); return c.failures; },
};
main(spec, import.meta.url);
