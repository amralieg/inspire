// walkrun1: Discover and Run rows REQ-024, REQ-065, REQ-066, REQ-048 on one installed App. Usage: --session ID
import * as lib from './walklib.mjs';
const a = lib.args();
const res = lib.results(a.out, { walk: 'walkrun1' });
const H = { Authorization: 'Bearer ' + process.env.WALK_TOKEN };
const browser = await lib.launch();
const facts = {};
const note = (k, v) => { facts[k] = v; console.log('FACT', k, JSON.stringify(v).slice(0, 600)); };

// REQ-066: measure the served main bundle (identity bytes and gzip transfer).
{
  const html = await (await fetch(lib.APP + '/', { headers: H })).text();
  const srcs = [...html.matchAll(/(?:src|href)="([^"]*assets\/[^"]+\.js)"/g)].map((m) => m[1]);
  const sizes = [];
  for (const s of srcs) {
    const r = await fetch(new URL(s, lib.APP + '/').href, { headers: { ...H, 'Accept-Encoding': 'identity' } });
    sizes.push([s, r.status, (await r.arrayBuffer()).byteLength]);
  }
  note('REQ066_scripts_in_html', sizes);
}

for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const row = async (id, fn) => {
    const m = lib.mark(log); const r = { id: `${id}_${viewport}`, viewport, failures: [], info: {} };
    try { await fn(r); } catch (e) { r.failures.push('harness: ' + String(e.message).split('\n')[0].slice(0, 250)); }
    r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    Object.assign(r, lib.since(log, m));
    r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
    console.log(`${r.rag} ${r.id} failures=${r.failures.join(' | ')} console=${r.consoleErrors.length} bad=${r.badResponses.join(',')} info=${JSON.stringify(r.info).slice(0, 500)}`);
    res.rows.push(r);
  };
  await page.goto(lib.APP + `/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await lib.settle(page, 3000);
  await row('REQ-024', async (r) => {
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    r.info.rows = await list.locator('[data-use-case-row]').count();
    await list.locator('[data-use-case-row]').first().locator('[data-row-name]').click();
    const reader = page.locator('[role=dialog], [data-reader]').first();
    const badge = page.locator('[data-value-badge]').first();
    await badge.waitFor({ timeout: 20000 });
    r.info.badgeText = (await badge.innerText()).replace(/\s+/g, ' ').slice(0, 200);
    for (const side of ['at stake', 'saved']) {
      const el = page.locator(`[data-value-headline="${side}"]`).first();
      const n = await el.count();
      r.info[side] = n ? (await el.innerText()).trim() : null;
      if (!n) r.failures.push(`no ${side} figure on the card`);
      else if (!/\d/.test(r.info[side])) r.failures.push(`${side} figure is not a number: "${r.info[side]}"`);
    }
  });
  await page.keyboard.press('Escape').catch(() => {});
  await page.goto(lib.APP + '/#/run', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await lib.settle(page, 3000);
  await row('REQ-065', async (r) => {
    const d = await page.evaluate(async () => {
      const dflt = await (await fetch('/api/defaults')).json();
      const q = `inspire_database=${encodeURIComponent(dflt.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(dflt.warehouseId || '')}`;
      const x = await fetch('/api/run/pages?' + q); const j = await x.json().catch(() => ({}));
      return { status: x.status, pages: (j.pages || []).map((p) => ({ kind: p.kind, id: p.id, name: p.name, state: p.state })) };
    });
    r.info.api = { status: d.status, pages: d.pages.length, framed: d.pages.slice(0, 6) };
    r.info.bodyText = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300);
    r.failures.push('BLOCKED-PRECONDITION: ' + (d.pages.length ? 'pages exist' : 'no delivered use case App on this install (run pages empty)'));
  });
  await page.screenshot({ path: `${a.out}/shots/REQ-048_${viewport}.png` }).catch(() => {});
  await context.close();
}
await browser.close();
res.facts = facts;
res.save();
