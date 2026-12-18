// wkp3: REQ-628 (visible text go/inspire), REQ-781/783 (currency picker: default USD, 50+ options, searchable), REQ-795 (Request Access calls the API, opens no tab).
// Usage: --noapp catalog.schema.table (a table the person reads and the App cannot) [--viewport desktop|laptop]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { SCREENS } from './rowwalk.mjs';

const a = args(); const out = a.out;
const res = results(out, { walk: 'wkp3rows' });
const browser = await launch();
let red = 0;
const startWizard = async (page) => {
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 3000);
};
for (const viewport of a.viewport ? [a.viewport] : SCREENS) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const rows = [];
  const row = async (id, fn) => {
    const f = []; const n0 = { c: log.consoleErrors.length, p: log.pageErrors.length, b: log.badResponses.length };
    let detail = '';
    try { detail = (await fn(f)) || ''; } catch (e) { f.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 240)}`); }
    const shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${shot}` }).catch(() => {});
    const own = { console: log.consoleErrors.slice(n0.c), page: log.pageErrors.slice(n0.p), bad: log.badResponses.slice(n0.b) };
    const rag = !f.length && !own.console.length && !own.page.length && !own.bad.length ? 'PASS' : 'FAIL';
    if (rag !== 'PASS') red++;
    const r = { id: `${id}_${viewport}`, viewport, rag, failures: f, detail, shot, ...own };
    console.log(`${rag} ${r.id} ${f.join(' | ')} ${detail} console=${own.console.length} page=${own.page.length} bad=${own.bad.join(',')}`);
    res.rows.push(r); res.save();
  };
  // asset hash served
  const html = await (await context.request.get(`${APP}/`)).text();
  res.assets = [...new Set([...html.matchAll(/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g)].map((m) => m[0]))].sort(); res.save();

  // REQ-628: every visible word "Inspire" outside a go/inspire name is a defect (code names, __inspire_ tables, URLs excluded)
  const bare = (t) => [...t.matchAll(/(?<![\w/_.-])Inspire(?![\w_.-])/g)].map((m) => t.slice(Math.max(0, m.index - 25), m.index + 25).replace(/\s+/g, ' '));
  await row('REQ-628', async (f) => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    let all = ''; const seen = {};
    const grab = async (name) => { const t = await page.locator('body').innerText(); seen[name] = t.length; all += '\n' + t; };
    await grab('home');
    if (!/go\/inspire/.test(all)) f.push('home shows no "go/inspire"');
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000); await grab('start');
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 3000); await grab('wizard');
    const title = await page.title(); all += '\n' + title;
    const hits = bare(all);
    if (hits.length) f.push(`visible bare "Inspire" ${hits.length}x: ${hits.slice(0, 4).join(' || ')}`);
    writeFileSync(`${out}/REQ-628_text_${viewport}.txt`, all);
    return `pages=${Object.keys(seen).join('+')} title=${title}`;
  });

  // REQ-781 + REQ-783
  let combo;
  await row('REQ-781', async (f) => {
    await startWizard(page);
    combo = page.locator('[data-currency-select] input[role=combobox]').first();
    await combo.waitFor({ state: 'visible', timeout: 30000 });
    const v = await combo.inputValue(); if (!/^USD/.test(v)) f.push(`default is not USD: "${v}"`);
    const lbl = await page.locator('label[for=run-currency]').innerText().catch(() => ''); if (!/currency/i.test(lbl)) f.push('no currency label');
    await combo.click(); await combo.fill('euro'); await settle(page, 800);
    await page.getByRole('option', { name: /^EUR/ }).click(); await settle(page, 800);
    const after = await combo.inputValue(); if (!/^EUR/.test(after)) f.push(`after picking Euro the field shows "${after}"`);
    return `default="${v}" picked="${after}"`;
  });
  await row('REQ-783', async (f) => {
    const n = Number(await combo.getAttribute('data-option-count')); if (!(n >= 50)) f.push(`only ${n} currencies`);
    await combo.click(); await combo.fill(''); await settle(page, 500);
    const all = await page.getByRole('option').count(); if (all < 50) f.push(`list shows ${all} options`);
    const checks = [['yen', /^JPY/], ['dirham', /^AED/], ['£', /^GBP/], ['CHF', /^CHF/], ['zzzz', null]];
    for (const [q, re] of checks) {
      await combo.fill(q); await settle(page, 500);
      if (re) { if (!(await page.getByRole('option', { name: re }).count())) f.push(`search "${q}" lacks ${re}`); }
      else if (!(await page.getByText('No currency matches').count())) f.push('no-match text missing');
    }
    await combo.fill('GBP'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await settle(page, 500);
    const kb = await combo.inputValue(); if (!/^GBP/.test(kb)) f.push(`keyboard pick left "${kb}"`);
    return `options=${n} keyboard="${kb}"`;
  });

  // REQ-795: Request Access goes through the App API (route is intercepted: nothing is sent to anyone), no tab opens
  await row('REQ-795', async (f) => {
    if (!a.noapp) { f.push('--noapp required'); return; }
    const [cat, sch, tab] = a.noapp.split('.');
    await startWizard(page);
    await page.getByLabel('Business Name', { exact: true }).fill('wkp3 access').catch(() => {});
    const next = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 3 && !(await page.locator('[data-wiz-step=data]').count()); k++) { if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click(); await next.click(); await settle(page, 2500); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${cat}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${sch}$`) }).click(); await settle(page, 3000);
    const rowText = await page.locator('body').innerText(); writeFileSync(`${out}/REQ-795_data_${viewport}.txt`, rowText);
    if (!rowText.includes(tab)) { f.push(`table ${tab} not listed`); return; }
    const names = await page.getByRole('button').evaluateAll((l) => l.map((x) => (x.getAttribute('aria-label') || x.innerText || '').trim()).filter((n) => /access|request|let go/i.test(n)));
    writeFileSync(`${out}/REQ-795_buttons_${viewport}.txt`, names.join('\n'));
    let posted = null; let popup = false;
    context.on('page', () => { popup = true; });
    await page.route('**/api/access-request*', async (route) => { const req = route.request(); if (req.method() === 'POST') { posted = { url: req.url().replace(APP, ''), body: String(req.postData() || '').slice(0, 300) }; await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [{ full_name: a.noapp, sent: true, destinations: ['walk-intercepted'], for: 'inspire' }] }) }); } else await route.continue(); });
    const rowEl = page.locator('tr, [role=row], li, div').filter({ hasText: new RegExp(`^\\s*${tab}\\b`) }).last();
    const btn = rowEl.getByRole('button', { name: /Let go\/inspire read|Request Access/ }).first();
    if (!(await btn.count())) { f.push(`no request button on the ${tab} row; buttons seen: ${names.slice(0, 6).join(' | ')}`); return; }
    await btn.click({ force: true }); await settle(page, 1500);
    const send = page.getByRole('button', { name: /^Request Access$|^Send/ }).first();
    if (!posted && await send.count()) { await send.click({ force: true }); await settle(page, 2500); }
    if (!posted) f.push('Request Access made no POST to the App API');
    if (popup) f.push('Request Access opened a new tab/window');
    return `POST=${posted ? posted.url : 'none'} body=${posted ? posted.body : ''}`;
  });
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
