// REQ-104 gap: the Permission Required dialog that Build Now's preflight raises. Its Copy button must put exactly the GRANT statements on the clipboard,
// and its statement box must scroll (overflow-y auto, bounded height) instead of growing past the viewport.
// Usage: --session <run id> [--uc <live use case id>]. Run it while the App service principal lacks READ METADATA on the source schema, so Build Now is refused with the dialog.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-104', title: 'Build Now permission dialog: Copy puts the GRANT text on the clipboard, statement box scrolls', needs: ['session'],
  route: (a) => (a.uc ? `/#/build/${a.session}/${a.uc}` : `/#/build/${a.session}`),
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    a.facts = {};
    await page.locator('[data-build-now]').first().waitFor({ timeout: 90000 });
    await page.locator('[data-build-now]').first().click();
    await page.locator('[data-permission-dialog]').first().waitFor({ timeout: 120000 }).catch(() => {});
    a.facts.dialog = await page.locator('[data-permission-dialog]').count();
    if (!a.facts.dialog) return;
    const adv = page.locator('[data-permission-advanced]').first();
    if (!(await adv.evaluate((e) => e.open))) await adv.locator('summary').click();
    await page.locator('[data-permission-box]').first().waitFor({ timeout: 10000 });
    a.facts.box = await page.evaluate(() => {
      const b = document.querySelector('[data-permission-box]'), cs = getComputedStyle(b), r = b.getBoundingClientRect();
      const before = b.scrollTop; b.scrollTop = b.scrollHeight; const moved = b.scrollTop > before;
      const pre = [...document.querySelectorAll('[data-permission-statements]')].map((p) => p.innerText);
      return { overflowY: cs.overflowY, maxHeight: cs.maxHeight, clientHeight: b.clientHeight, scrollHeight: b.scrollHeight, bottom: r.bottom, vh: innerHeight, scrolled: moved, shown: pre.join('\n') };
    });
    await page.locator('[data-permission-advanced] button', { hasText: /^Copy$/ }).first().click();
    await page.waitForTimeout(500);
    a.facts.copiedLabel = await page.locator('[data-permission-advanced] button', { hasText: /^Copied$/ }).count();
    a.facts.clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => `ERR ${e.message}`));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.facts.dialog > 0, 'Build Now raised no Permission Required dialog (grants present: remove the App SP READ METADATA grant and re-walk)');
    if (!a.facts.dialog) return c.failures;
    const f = a.facts, clip = String(f.clip || ''), grants = clip.split('\n').filter(Boolean);
    c.ok(/auto|scroll/.test(f.box.overflowY), `statement box overflow-y is ${f.box.overflowY}`);
    c.ok(f.box.maxHeight !== 'none', 'statement box has no max height');
    c.ok(f.box.bottom <= f.box.vh, `statement box bottom ${f.box.bottom} is past the viewport ${f.box.vh}`);
    c.ok(f.box.scrollHeight <= f.box.clientHeight || f.box.scrolled, 'statement box overflows but does not scroll');
    c.ok(f.copiedLabel > 0, 'Copy button did not change to Copied');
    c.ok(!clip.startsWith('ERR') && grants.length > 0, `clipboard unreadable or empty: ${clip.slice(0, 120)}`);
    c.ok(grants.every((g) => /^GRANT .*;$/i.test(g)), `clipboard holds a line that is not a GRANT statement ending in ';': ${clip.slice(0, 300)}`);
    const norm = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean).join('\n');
    c.ok(norm(f.box.shown) === norm(clip), 'clipboard text differs from the statements shown in the dialog');
    a.evidence = { clip: clip.slice(0, 600), box: { ...f.box, shown: undefined }, copiedLabel: f.copiedLabel };
    console.log('EVIDENCE', JSON.stringify(a.evidence));
    return c.failures;
  },
};
main(spec, import.meta.url);
