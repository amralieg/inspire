// REQ-406: every Permission Required dialog shows Request access as the primary action, and the request lands in the Databricks Request for Access form.
// Usage: --app-sp <App service principal client id> --schema <catalog.schema the App cannot read>. The dialog is raised with the product's own raisePermissions (as walk311).
// The walk never sends a request (it would message the data owner). When the check offers a destination it asserts the offer and the form link;
// when it offers none it presses Request access and asserts the Databricks Permissions page steps and link open instead of a dead end.
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';

export const spec = {
  id: 'REQ-406', title: 'Permission Required: Request access is primary and lands in the Databricks Request for Access form', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    const [cat, sch] = String(a.schema).split('.');
    const sql = `GRANT USE SCHEMA ON SCHEMA \`${cat}\`.\`${sch}\` TO \`${a['app-sp']}\``;
    a.checks = [];
    page.on('response', async (r) => {
      if (/\/api\/access-request\/check/.test(r.url())) a.checks.push({ status: r.status(), body: await r.json().catch(() => null) });
    });
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    a.raised = await page.evaluate(raiseInPage, sql);
    a.seen = await page.evaluate(async (cat) => { const r = await fetch('/api/catalogs'); const j = await r.json().catch(() => null); const list = Array.isArray(j) ? j : (j?.catalogs || []); return { status: r.status, n: list.length, hasCatalog: list.some((c) => (c.name || c) === cat) }; }, cat).catch((e) => ({ error: String(e) }));
    console.log('PERSON_CATALOGS', JSON.stringify(a.seen));
    await page.waitForTimeout(7000);
    const dlg = page.locator('[data-permission-dialog]');
    const btn = dlg.locator('[data-request-access]');
    a.offered = await btn.count() > 0;
    a.layout = await dlg.evaluate((d) => {
      const bs = [...d.querySelectorAll('button')].filter((b) => b.closest('footer, [class*="footer"], div') && b.getBoundingClientRect().width > 0 && !b.closest('details'));
      const r = bs.map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText.trim(), x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), bg: getComputedStyle(b).backgroundColor }; });
      const box = d.querySelector('[role=dialog]')?.getBoundingClientRect() || d.getBoundingClientRect();
      return { buttons: r, dialog: { x: Math.round(box.x), w: Math.round(box.width), vw: innerWidth } };
    }).catch((e) => ({ error: String(e) }));
    console.log('LAYOUT', JSON.stringify(a.layout));
    console.log('CHECKS', JSON.stringify(a.checks).slice(0, 900));
    const offerShownNow = a.checks.some((c) => c.body?.offered);
    if (a.offered && !offerShownNow) {
      await btn.click(); // no destination: nothing is sent, the Databricks Permissions steps open
      await page.waitForTimeout(4000);
    }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    const dlg = page.locator('[data-permission-dialog]');
    c.ok(await dlg.count() === 1, `expected exactly one Permission Required dialog, found ${await dlg.count()}`);
    const text = await dlg.innerText().catch(() => '');
    console.log('DIALOG', text.replace(/\s+/g, ' ').slice(0, 700));
    c.ok(/Permission Required/.test(text), 'the dialog is not titled Permission Required');
    const offerBody = a.checks.find((x) => x.body)?.body;
    c.ok(a.checks.length > 0 && a.checks.every((x) => x.status < 400), `access-request check responses: ${JSON.stringify(a.checks.map((x) => x.status))}`);
    const offered = !!offerBody?.offered;
    const links = offerBody?.links || [];
    console.log('OFFERED', offered, 'LINKS', JSON.stringify(links).slice(0, 500));
    c.ok(a.offered, 'Request access button is missing from the dialog');
    const primary = (a.layout?.buttons || []).find((b) => b.t);  // the icon-only close button has no text and is not an action
    c.ok(primary && /Request access/i.test(primary.t), `the first action is ${primary?.t}, not Request access`);
    if (offered) {
      c.ok(links.some((l) => /^https?:\/\//.test(l.url || '')), 'the check offers no Databricks Request for Access link');
    } else {
      const sawPage = /Permissions page|Request access on|Request not sent|Databricks/i.test(text) && (await page.locator('[data-request-steps], [data-request-form-link]').count() + (/Open the Permissions page/.test(text) ? 1 : 0)) > 0;
      c.ok(sawPage, 'no destination: neither the Permissions page steps nor its link opened after Request access');
    }
    const bs = a.layout?.buttons || [];
    for (let i = 1; i < bs.length; i++) if (bs[i].y === bs[i - 1].y) c.ok(bs[i].x - (bs[i - 1].x + bs[i - 1].w) >= 4, `footer buttons touch: ${bs[i - 1].t} / ${bs[i].t}`);
    c.ok(a.layout?.dialog && a.layout.dialog.x >= 0 && a.layout.dialog.x + a.layout.dialog.w <= a.layout.dialog.vw, 'the dialog overflows the viewport');
    const adv = dlg.locator('details[data-permission-advanced]');
    c.ok(await adv.count() === 1, 'no Advanced section');
    if (await adv.count()) { await adv.evaluate((el) => { el.open = true; }); await page.waitForTimeout(500); c.ok(/GRANT USE SCHEMA/.test(await dlg.innerText()), 'the GRANT text is not under Advanced'); }
    return c.failures;
  },
};
main(spec, import.meta.url);
