// REQ-175 (decision 10B): every use case name on the Review page is 2 to 6 plain words, never "<name> using <technique>"; the technique sits in the subtitle ("Technique: <label>").
// Usage: --session <finished run id>. Reads the names from the "Select <name>" checkboxes of the Review list (the Select all box is not a use case).
import { checks, main } from './rowwalk.mjs';
export const wordCount = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
export const nameProblems = (names) => {
  const out = [];
  if (!names.length) return ['no use case names on the Review page'];
  for (const n of names) {
    const w = wordCount(n);
    if (w < 2 || w > 6) out.push(`"${n}" has ${w} words (want 2 to 6)`);
    if (/\susing\s/i.test(n)) out.push(`"${n}" carries the technique ("using ...")`);
  }
  return out;
};
export const spec = {
  id: 'REQ-175', title: 'Use case names are 2 to 6 plain words; the technique is in the subtitle', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 90000 }); },
  async expect(page) {
    const c = checks();
    const labels = await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') || ''));
    const names = labels.filter((x) => x !== 'Select all').map((x) => x.replace(/^Select /, ''));
    for (const p of nameProblems(names)) c.ok(false, p);
    const body = await page.locator('body').innerText();
    c.ok(/Technique:/.test(body), 'no "Technique:" subtitle line on the page');
    console.log(`REQ-175 names=${names.length}: ${JSON.stringify(names.slice(0, 30))}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
