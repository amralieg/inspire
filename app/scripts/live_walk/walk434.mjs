// REQ-434: the value disclaimer shows on the value card, in the use case drawer, in the Calculate dialog and in the exports.
// Usage: --session <run id with value use cases>. Rows: REQ-434-CARD, REQ-434-DRAWER, REQ-434-DIALOG, REQ-434-EXPORT (one screenshot each).
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const STEP_LIMIT = 20;
const SHORT = 'Estimated, not promised';
const out = () => { const i = process.argv.indexOf('--out'); return (i > 0 && process.argv[i + 1]) || process.env.WALK_OUT || '.'; };
const shot = (page, id) => { mkdirSync(`${out()}/shots`, { recursive: true }); return page.screenshot({ path: `${out()}/shots/${id}_${page.viewportSize().width}.png` }).catch(() => {}); };
const expect_enabled = async (btn) => { for (let t = 0; t < 24; t++) { if (await btn.isEnabled().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 5000)); } return false; };
export const spec = {
  id: 'REQ-434', title: 'Value disclaimer on card, drawer, Calculate dialog and exports', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    this.f = [];
    const fail = (row, why) => this.f.push(`${row}: ${why}`);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    await page.waitForTimeout(2500);
    // CARD: the page shows the disclaimer note once, and a value box carries it as its title.
    const note = await page.locator('[data-value-disclaimer]').count();
    const boxTitle = await page.locator('[data-value-box][data-value-yearly]').first().getAttribute('title').catch(() => null);
    const info = await page.locator('[data-value-info]').count();
    this.card = { note, boxTitle: (boxTitle || '').slice(0, 80), info };
    if (!note && !(boxTitle || '').includes(SHORT.split(',')[0]) && !info) fail('REQ-434-CARD', `no disclaimer note, value-box title or info icon (note=${note} info=${info} title=${boxTitle})`);
    await shot(page, 'REQ-434-CARD');
    // DRAWER: open the first use case; the drawer must show a value box with the disclaimer title, the note or the info icon.
    const title = await page.getByRole('checkbox', { name: UC_SELECT }).first().getAttribute('aria-label').catch(() => '');
    await page.getByText(title.replace(/^Select /, ''), { exact: true }).first().click().catch((e) => fail('REQ-434-DRAWER', `could not open use case: ${String(e.message).split('\n')[0]}`));
    await page.waitForTimeout(2500);
    const scope = page.locator('[role=dialog]:visible, aside:visible, [data-drawer]:visible').first();
    const dr = await scope.locator('[data-value-disclaimer], [data-value-info], [data-value-box][title*="Estimated"]').count().catch(() => 0);
    this.drawer = dr;
    if (!dr) fail('REQ-434-DRAWER', 'no disclaimer note, info icon or titled value box inside the opened use case drawer');
    await shot(page, 'REQ-434-DRAWER');
    // DIALOG: Calculate value / Edit value opens the value dialog; step through to the save step, which shows the disclaimer.
    // The list card behind the drawer has its own Edit button; click only the one inside the open drawer (REQ-434 walker defect, q434r2sr4).
    const inDrawer = scope.locator('[data-value-edit], [data-value-calculate], button[aria-label="Edit value"], button:has-text("Calculate value")').first();
    await inDrawer.click({ timeout: 20000 }).catch((e) => fail('REQ-434-DIALOG', `no Edit or Calculate button inside the drawer: ${String(e.message).split('\n')[0]}`));
    // An already-calculated value box opens a small edit panel first; its Recalculate button opens the Calculate dialog.
    const recalc = page.locator('[role=dialog]:visible').getByRole('button', { name: /^Recalculate/ }).first(); // the edit panel is its own dialog, outside the drawer (q434nr5)
    if (await recalc.waitFor({ timeout: 5000 }).then(() => true, () => false)) await recalc.click({ timeout: 20000 }).catch(() => {});
    const dlg = page.locator('[role=dialog]').last();
    let seen = 0;
    try {
      await dlg.waitFor({ timeout: 30000 });
      for (let i = 0; i < STEP_LIMIT && !seen; i++) {
        seen = await dlg.locator('[data-value-disclaimer]').count();
        if (seen) break;
        const next = dlg.getByRole('button', { name: /^(Next|Continue)/ }).first();
        // The data step reads the metastore first and keeps Next disabled meanwhile: wait for it instead of giving up.
        if (!(await next.count()) || !(await next.waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false))) break;
        if (!(await expect_enabled(next))) break;
        await next.click().catch(() => {}); await page.waitForTimeout(3000);
      }
    } catch (e) { fail('REQ-434-DIALOG', `value dialog did not open: ${String(e.message).split('\n')[0]}`); }
    this.dialog = seen;
    if (!seen) fail('REQ-434-DIALOG', 'no [data-value-disclaimer] in the Calculate dialog after stepping to its last step');
    await shot(page, 'REQ-434-DIALOG');
    await page.keyboard.press('Escape').catch(() => {});
    // EXPORT: Download menu, Excel + PDF + PowerPoint; the downloaded file must hold the caveat text.
    await page.goto(`${process.env.WALK_APP.replace(/\/$/, '')}/#/review/${a.session}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.waitForTimeout(3000);
    this.exports = {};
    for (const kind of ['xlsx', 'pdf', 'pptx']) {
      try {
        const menu = page.locator('[data-run-download] button[aria-haspopup=menu]').first();
        await menu.click({ timeout: 20000 });
        const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.locator(`[data-run-download-kind="${kind}"]`).first().click()]);
        const p = `${out()}/dl_${kind}_${page.viewportSize().width}`; await dl.saveAs(p);
        const buf = readFileSync(p);
        let text = buf.toString('latin1');
        if (kind !== 'pdf') { const { execFileSync } = await import('node:child_process'); try { text = execFileSync('python3', ['-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);sys.stdout.write("".join(z.read(n).decode("utf8","ignore") for n in z.namelist() if n.endswith(".xml")))', p], { maxBuffer: 1 << 28 }).toString('utf8'); } catch (e) { text = ''; } }
        this.exports[kind] = { bytes: buf.length, caveat: /Estimate|promised|guarantee/i.test(text) };
        if (kind === 'pdf' && !this.exports[kind].caveat) this.exports[kind].note = 'pdf text is compressed; size only';
      } catch (e) { fail('REQ-434-EXPORT', `${kind}: ${String(e.message).split('\n')[0].slice(0, 160)}`); }
      await page.keyboard.press('Escape').catch(() => {});
    }
    for (const k of ['xlsx', 'pptx']) if (this.exports[k] && !this.exports[k].caveat) fail('REQ-434-EXPORT', `${k} holds no disclaimer text`);
    await shot(page, 'REQ-434-EXPORT');
    try { writeFileSync(`${out()}/req434_detail_${page.viewportSize().width}.json`, JSON.stringify({ card: this.card, drawer: this.drawer, dialog: this.dialog, exports: this.exports, failures: this.f }, null, 1)); } catch {}
  },
  async expect() { return this.f || ['steps did not run']; },
};
main(spec, import.meta.url);
