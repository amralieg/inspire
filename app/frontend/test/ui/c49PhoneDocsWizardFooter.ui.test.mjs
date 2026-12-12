// c49 CUJ-B BUG-20 (REQ-503, REQ-806): at 390 px the Generate documents wizard must fit the screen, so the footer's Cancel/Back and Next
// buttons are hit at their centre (nothing from the body or the other button on top) and are at least 24 px tall, on two pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toDocuments, closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const probe = (el) => {
  const r = el.getBoundingClientRect();
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { h: r.height, left: r.left, right: r.right, ok: !!top && (top === el || el.contains(top)), top: top ? `${top.tagName}.${top.className}` : null };
};

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
// Real use case names are long, and the run has per use case documents (the "Use cases with documents" rows): neither may widen the page past the screen.
const LONG = (name) => `${name}: catch repeat card charges and flag franchise sales drift across every region`;
const RESULTS = { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => ({ ...u, Name: LONG(u.Name), docs_generated_at: '2026-03-04T10:00:00Z' })) })) };
const file = (name, size = 138000) => ({ name, path: `${GENERATED}/${name}`, is_directory: false, file_size: size, modified_at: Date.parse('2026-03-04T10:00:00Z') });

test('C47-CUJ-B-BUG-20: at 390 px the wizard footer buttons are reachable on the Documents and Style and color pages', async () => {
  const files = [file('Acme_Corporation_use_case_strategy_report_final_for_all_franchises_2026.xlsx'), file('Acme_Corporation_use_case_strategy_report_final.pdf'),
    file('Acme_Corporation_batch_report_two.pdf', 64000), file('Acme_Corporation_use_case_strategy_deck_final_for_all_franchises_2026.pptx', 326000)];
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.get('/api/workspace/list', (_req, res) => res.json({ files }));
  };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: RESULTS }, '', { mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    // The walk's phone is a mobile device (isMobile, 2x) on the real index.html (it has a viewport meta; the test page has none, so add it): a wider-than-screen page widens the layout viewport there.
    await page.evaluate(() => { const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width, initial-scale=1.0'; document.head.appendChild(m); });
    await (await page.context().newCDPSession(page)).send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await toDocuments(page);
    await page.locator('[data-doc-file]').first().waitFor({ timeout: 20000 });
    const wide = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, over: [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > 392).slice(0, 8).map((el) => `${el.tagName}.${String(el.className).slice(0, 50)}`) }));
    assert.ok(wide.scrollWidth <= 390, `the Overview Documents page stays inside the 390 px screen: ${JSON.stringify(wide)}`);
    await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Generate documents' });
    await dialog.locator('[data-docs-page="documents"]').waitFor({ timeout: 10000 });
    await page.waitForTimeout(400);
    const names = await dialog.locator('span[title]').first().getAttribute('title');
    assert.ok(names.length > 120, `the header lists long use case names (${names.length} chars: ${names.slice(0, 80)})`);
    const check = async (label, names) => {
      const box = await dialog.evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right }; });
      assert.ok(box.left >= 0 && box.right <= 390, `${label}: the dialog stays inside the 390 px screen: ${JSON.stringify(box)}`);
      for (const name of names) {
        const button = dialog.getByRole('button', { name });
        const hit = await button.evaluate(probe);
        assert.ok(hit.h >= 24, `${label}: ${name} is ${hit.h} px tall`);
        assert.ok(hit.left >= 0 && hit.right <= 390, `${label}: ${name} is on screen ${hit.left}..${hit.right}`);
        assert.ok(hit.ok, `${label}: ${name} is covered by ${hit.top}`);
        await button.click({ trial: true, timeout: 3000 });
      }
    };
    await check('Documents', [/^Cancel/, /^Next/]);
    for (let i = 0; i < 6 && !(await dialog.locator('[data-docs-page="style"]').count()); i += 1) {
      await dialog.getByRole('button', { name: /^Next/ }).click();
      await page.waitForTimeout(300);
    }
    await dialog.locator('[data-docs-page="style"]').waitFor({ timeout: 10000 });
    await check('Style and color', [/^Back/, /^Next/]);
  } finally { await ui.close(); }
});
