// REQ-269: in the generated App, a Genie count over a result table of a sampled first-run scope says it covers the first-run sample and how many records.
// Usage: --genapp <generated App URL>. Asks one count question in the Genie panel at 1440x900 and 1280x800; PASS when the answer names the sample and a record count.
import { checks, main } from './rowwalk.mjs';
export const QUESTION = 'How many trips are there in total?';
export const SAMPLE_WORDS = /\b(first[- ]run|sampl(?:e|ed))\b/i;
export const COUNT_WORDS = /\b\d[\d,]*\s+(?:records?|rows?|trips?)\b|\b(?:records?|rows?|trips?)\W{0,12}\d[\d,]*/i;
export const spec = {
  id: 'G01_269_genie_sample_scope', title: 'Genie count says it covers the first-run sample and its record count', needs: ['genapp'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(8000);
    const box = page.getByLabel('Your question').first();
    await box.waitFor({ state: 'visible', timeout: 30000 });
    await box.fill(QUESTION); await page.getByRole('button', { name: 'Send' }).click();
    const log = page.getByRole('log', { name: 'Genie conversation' });
    await page.waitForFunction(() => { const l = document.querySelector('[role=log]'); return l && !l.querySelector('.animate-spin,[aria-busy=true]') && /\d/.test(l.innerText.split(/\n/).slice(-6).join(' ')); }, null, { timeout: 150000 }).catch(() => {});
    await page.waitForTimeout(8000);
    a.answer = (await log.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  },
  async expect(page, a = {}) {
    const c = checks(); const t = a.answer || '';
    console.log(`GENIE_ANSWER ${t.slice(-700)}`);
    c.ok(t.length > 0, 'no Genie answer text');
    c.ok(COUNT_WORDS.test(t), `answer names no record count: ${t.slice(-200)}`);
    c.ok(SAMPLE_WORDS.test(t), `answer does not say it covers the first-run sample: ${t.slice(-200)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
