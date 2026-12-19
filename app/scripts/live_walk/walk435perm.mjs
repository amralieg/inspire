// REQ-435 (v435 gap): in the Permission Required dialog the Copy button puts the GRANT statements on the clipboard, and the statement box scrolls when the list is long.
// Raises one grant list of 30 statements with the product's raisePermissions, opens Advanced, clicks Copy and reads the clipboard; measures the box (overflow-y auto, scrollHeight > clientHeight, scrolls).
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';

export const STATEMENTS = Array.from({ length: 30 }, (_, i) => `GRANT SELECT ON TABLE \`walk435\`.\`walk435\`.\`t${i}\` TO \`walk435-principal\``);

// Pure: every wrong thing in the facts a walk collected.
export const problemsOf = (s) => {
  const out = [];
  if (s.raised !== 'raised') out.push(`the dialog could not be raised: ${s.raised}`);
  if (!s.dialog) out.push('the Permission Required dialog did not open');
  if (!s.copyButton) out.push('no Copy button in the dialog');
  if (!s.copied) out.push('the clipboard is empty after Copy');
  else for (const st of STATEMENTS) if (!s.copied.includes(`\`t${STATEMENTS.indexOf(st)}\``)) { out.push(`clipboard text lacks statement ${STATEMENTS.indexOf(st)}`); break; }
  if (s.copied && /Rebuild|directly|Try again/i.test(s.copied)) out.push('clipboard text carries prose, not only GRANT statements');
  if (!(s.box && /auto|scroll/.test(s.box.overflowY))) out.push(`statement box does not scroll: overflow-y=${s.box && s.box.overflowY}`);
  if (!(s.box && s.box.scrollHeight > s.box.clientHeight)) out.push(`statement box does not overflow with 30 statements: ${JSON.stringify(s.box)}`);
  if (!(s.box && s.box.scrolledTo > 0)) out.push('statement box did not scroll when asked');
  return out;
};

export const spec = {
  id: 'REQ-435', title: 'Permission dialog: Copy clipboard text and scrollable statement box', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    const s = a.state || (a.state = {});
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.waitForTimeout(4000);
    s.raised = await page.evaluate(async (sts) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((x) => x.src).find((x) => /\/assets\/index-[^/]+\.js$/.test(x));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      fn([{ principal: 'walk', statements: sts, why: 'REQ-435 walk' }], {}, { explicit: true });
      return 'raised';
    }, STATEMENTS);
    await page.waitForTimeout(4000);
    const dlg = page.locator('[data-permission-dialog]').last();
    s.dialog = (await dlg.count()) > 0;
    const adv = dlg.locator('[data-permission-advanced]');
    if (await adv.count() && !(await adv.evaluate((e) => e.open))) await adv.locator('summary').click();
    const copy = dlg.getByRole('button', { name: 'Copy', exact: true });
    s.copyButton = (await copy.count()) > 0;
    if (s.copyButton) { await copy.click(); await page.waitForTimeout(800); s.copied = await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e.message)); s.copiedLabel = await dlg.getByRole('button', { name: 'Copied' }).count(); }
    const box = dlg.locator('[data-permission-box]').first();
    s.box = await box.evaluate((e) => { const cs = getComputedStyle(e); const r = { overflowY: cs.overflowY, scrollHeight: e.scrollHeight, clientHeight: e.clientHeight }; e.scrollTop = 120; r.scrolledTo = e.scrollTop; return r; }).catch(() => null);
    await page.screenshot({ path: `${a.out}/shots/REQ-435_${page.viewportSize().width}.png` }).catch(() => {});
    console.log(`REQ435PERM ${JSON.stringify({ ...s, copied: (s.copied || '').slice(0, 200) })}`);
  },
  async expect(page, a) {
    const c = checks();
    for (const m of problemsOf(a.state || {})) c.ok(false, m);
    return c.failures;
  },
};
main(spec, import.meta.url);
