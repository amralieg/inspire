// REQ-C47-CUJ-B-BUG-11 (phone Documents cards stretch, Generate unreachable) is covered here.
// c49 CUJ-B BUG-11 (REQ-503): at 390 px the Overview > Documents "Generate" buttons must be hit by a click at their centre
// (nothing from a sibling row, a file row or a bar may sit on top) and be at least 24 px tall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toDocuments, closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
const stamp = Date.parse('2026-03-04T10:00:00Z');
const file = (name, size = 138000) => ({ name, path: `${GENERATED}/${name}`, is_directory: false, file_size: size, modified_at: stamp });

test('BUG-11: at 390 px every Documents Generate button is hit at its centre and is at least 24 px tall', async () => {
  const files = [file('Acme_Corporation_use_case_strategy_report_final_for_all_franchises_2026.xlsx'), file('Acme_Corporation_use_case_strategy_report_final.pdf'),
    file('Acme_Corporation_batch_report_two.pdf', 64000), file('Acme_Corporation_use_case_strategy_deck_final_for_all_franchises_2026.pptx', 326000)];
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.get('/api/workspace/list', (_req, res) => res.json({ files }));
  };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 390, height: 800 });
    await toDocuments(page);
    await page.locator('[data-doc-file]').first().waitFor({ timeout: 20000 });
    const slots = await page.locator('[data-overall-doc]').evaluateAll((els) => els.map((el) => [el.getAttribute('data-overall-doc'), Math.round(el.getBoundingClientRect().right)]));
    assert.ok(slots.every(([, right]) => right <= 390), `every overall document card stays inside the 390 px screen: ${JSON.stringify(slots)}`);
    const buttons = page.locator('[data-overall-doc] button').filter({ hasText: 'Generate' });
    const n = await buttons.count();
    assert.ok(n >= 3, `a Generate button per Excel, PDF and PowerPoint slot (${n})`);
    for (let i = 0; i < n; i += 1) {
      const button = buttons.nth(i);
      await button.scrollIntoViewIfNeeded();
      const hit = await button.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { h: r.height, ok: !!top && (top === el || el.contains(top)), top: top ? `${top.tagName}.${top.className}` : null };
      });
      assert.ok(hit.h >= 24, `Generate ${i} is ${hit.h} px tall`);
      assert.ok(hit.ok, `Generate ${i} is covered by ${hit.top}`);
      await button.click({ trial: true, timeout: 3000 });
    }
  } finally {
    await ui.close();
  }
});
