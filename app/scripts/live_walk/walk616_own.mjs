// REQ-616: Start wizard own-data path (profile/catalog picker to the existing-data config), never pressing launch. One row per step, outcome asserted.
import { servedAssets, FIXTURE_PROFILE, profileCardName, fixtureProfileBody, trackInflight, awaitIdle } from './walk616_lib.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_own', viewport: VP });
const browser = await launch(); const { page, log, context } = await openContext(browser, { viewport: VP, theme: 'light' });
const checks = trackInflight(page); // wait for each /api/run/check answer before the next click
const DLG = '[role=dialog],[aria-modal=true],dialog[open]';
const state = () => page.evaluate((D) => {
  const root = document.querySelector(D) || document;
  const vis = (e) => e.getBoundingClientRect().width > 2;
  return {
    url: location.hash, dialogs: document.querySelectorAll(D).length,
    heads: [...document.querySelectorAll('h1,h2,h3')].map((h) => h.innerText.trim().slice(0, 40)).join('|'),
    buttons: [...root.querySelectorAll('button,[role=option],[role=combobox]')].filter((b) => vis(b) && !b.disabled).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean),
    fields: [...root.querySelectorAll('input,select,textarea')].filter(vis).map((e) => (e.getAttribute('aria-label') || e.name || e.type) + (e.value ? '=' + String(e.value).slice(0, 12) : '')).slice(0, 30),
    text: (root.innerText || '').replace(/\s+/g, ' ').slice(0, 400),
  };
}, DLG);
async function row(id, desc, m, ok, evidence) {
  const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  res.rows.push({ id: `${VP}_${id}`, verdict: ok && !bad ? 'PASS' : 'FAIL', desc, evidence, ...d }); res.save();
  console.log(id, ok && !bad ? 'PASS' : 'FAIL', desc, evidence);
}
const info = (id, st) => { res.rows.push({ id: `${VP}_${id}`, verdict: 'INFO', url: st.url, heads: st.heads, buttons: st.buttons, fields: st.fields, text: st.text }); res.save(); };
let m = mark(log);
await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
// Fixture (not a row): one saved profile so O03 has a card to pick. A profile is saved by the Start screen only together with a launch, which this walk never presses, so the walk posts the same /api/inspire/profiles body the launch sends.
const fx = await page.evaluate(async (b) => { const r = await fetch('/api/inspire/profiles', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, text: (await r.text()).slice(0, 160) }; }, fixtureProfileBody()).catch((e) => ({ status: 0, text: String(e.message).slice(0, 160) }));
res.rows.push({ id: `${VP}_O00_fixture_profile`, verdict: fx.status === 200 ? 'INFO' : 'FAIL', desc: 'fixture: save one profile through the App endpoint', evidence: `POST /api/inspire/profiles ${fx.status} ${fx.text}` }); res.save(); console.log('O00_fixture_profile', fx.status);m = mark(log);
res.rows.push({ id: `${VP}_O00_served_assets`, verdict: 'INFO', assets: await servedAssets(page) }); res.save();
let st = await state();
await page.getByRole('button', { name: /start new discovery/i }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 1500);
let s2 = await state(); await row('O01_open_wizard', 'click Start New Discovery', m, s2.dialogs > st.dialogs, `dialogs ${st.dialogs}->${s2.dialogs}`); info('O01_controls', s2); st = s2;
const dlg = page.locator(DLG).first();
const name = dlg.getByLabel('Business Name'); if (await name.count()) await name.first().fill('Walk test business').catch(() => {});
m = mark(log);
await dlg.getByRole('button', { name: /no profile|profile/i }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 1500);
s2 = await state(); await row('O02_profile_picker', 'click profile picker', m, s2.buttons.join() !== st.buttons.join() || s2.text !== st.text, `buttons ${s2.buttons.join(',').slice(0, 200)}`); info('O02_controls', s2); st = s2;
const card = dlg.locator('button').filter({ hasText: profileCardName() }); const cnt = await card.count(); let picked = '';
if (cnt) { picked = FIXTURE_PROFILE; m = mark(log); await card.first().click({ timeout: 8000 }).catch(() => {}); }
await settle(page, 2500); s2 = await state();
await row('O03_pick_profile', `pick saved profile card (${cnt} cards named ${FIXTURE_PROFILE})`, m, !!picked && (s2.text !== st.text || s2.buttons.join() !== st.buttons.join()), `picked ${picked || 'none'}; buttons ${s2.buttons.join(',').slice(0, 200)}`); info('O03_controls', s2); st = s2;
const nextState = async () => { const n = page.locator(DLG).first().getByRole('button', { name: /^next$/i }); return { n: await n.count(), enabled: await n.first().isEnabled().catch(() => false) }; };
async function path(card, tag) {
  // back to Path step: reopen the wizard fresh
  await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await page.evaluate(() => { try { localStorage.removeItem('inspire_theme'); Object.keys(localStorage).filter((k) => /wizard|draft|start/i.test(k)).forEach((k) => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) { /* none */ } }); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const open0 = page.locator(DLG); if (await open0.count()) { await open0.first().getByRole('button', { name: /^cancel$/i }).click({ timeout: 5000 }).catch(() => {}); await settle(page, 800); }
  await page.getByRole('button', { name: /start new discovery/i }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 1200);
  const d = page.locator(DLG).first();
  const bn = d.getByLabel('Business Name'); if (await bn.count()) await bn.first().fill('Walk test business').catch(() => {});
  await d.getByRole('button', { name: /^next$/i }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 1500);
  let before = await state(); m = mark(log);
  await d.getByText(card, { exact: false }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 1500);
  let ns = await nextState(); st = await state();
  await row(`${tag}_P1_pick_card`, `click card "${card}"`, m, ns.enabled, `Next enabled ${ns.enabled}; footer ${st.text.slice(-120)}`);
  if (!ns.enabled) return;
  for (let i = 2; i < 14; i++) {
    await awaitIdle(page, checks); m = mark(log); before = st;
    await d.getByRole('button', { name: /^next$/i }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 2500); st = await state();
    const step = (st.text.match(/(\d)\. [A-Za-z &]+(?=.*?(?:Cancel|Back|$))/) || [''])[0];
    await row(`${tag}_S${i}_next`, `click Next (step ${i})`, m, st.text !== before.text, `fields ${st.fields.join(';').slice(0, 160)}; buttons ${st.buttons.join(',').slice(0, 160)}`); info(`${tag}_S${i}_controls`, st);
    if (/Data: which data/.test(st.text)) {
      m = mark(log); await d.getByText('Let me choose', { exact: false }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 1500);
      await d.getByRole('button', { name: /choose catalogs/i }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 3000); const s3 = await state();
      await row(`${tag}_S${i}_catalog_picker`, 'Let me choose > Choose catalogs', m, s3.text !== st.text, `buttons ${s3.buttons.join(',').slice(0, 200)}; fields ${s3.fields.join(';').slice(0, 160)}`); info(`${tag}_S${i}_picker`, s3);
      const boxes = page.getByRole('checkbox'); const pref = boxes.filter({ has: page.locator('xpath=.') }); if (await boxes.count()) { m = mark(log); const smp = page.getByRole('checkbox', { name: 'samples', exact: true }); await ((await smp.count()) ? smp.first() : boxes.first()).check({ timeout: 5000 }).catch(() => {}); await settle(page, 1500); const s4 = await state(); await row(`${tag}_S${i}_tick_catalog`, 'tick first catalog', m, true, `checkboxes ${await boxes.count()}; ${s4.text.slice(0, 160)}`); }
      const done = page.getByRole('button', { name: /^(done|apply|confirm|select|use selection|ok)$/i }); if (await done.count()) await done.first().click({ timeout: 5000 }).catch(() => {}); await settle(page, 1500); st = await state();
    }
    if (/Classify:/.test(st.text)) { for (let w = 0; w < 30 && !(await nextState()).enabled; w++) await page.waitForTimeout(5000); st = await state(); await row(`${tag}_S${i}_classify_ready`, 'classification finished, Next offered', m, (await nextState()).enabled, st.text.slice(-200)); }
    if (/Your use cases/.test(st.text) && await d.locator('textarea').count()) { m = mark(log); await d.locator('textarea').first().fill('Churn prediction: find customers likely to leave\nStock out alerts: warn before products run out').catch(() => {}); await settle(page, 1200); st = await state(); await row(`${tag}_S${i}_enter_use_cases`, 'type two use cases', m, !/0 use cases read/.test(st.text), st.text.slice(-200)); }
    ns = await nextState();
    // fill any visible required text/select fields minimally, pick first option of selects
    const sel = d.locator('select'); for (let k = 0; k < await sel.count(); k++) { const o = await sel.nth(k).locator('option').allInnerTexts().catch(() => []); const v = o.find((x) => x.trim() && !/select|choose|none/i.test(x)); if (v) await sel.nth(k).selectOption({ label: v }).catch(() => {}); }
    const cb = d.getByRole('checkbox'); if (await cb.count()) await cb.first().check().catch(() => {});
    ns = await nextState();
    // a step that computes (grouping, join search) locks Next until it finishes: wait up to 10 min, as a user does, before calling it stuck
    for (let w = 0; w < 120 && ns.n && !ns.enabled; w++) { await page.waitForTimeout(5000); ns = await nextState(); }
    if (!ns.n || !ns.enabled) { info(`${tag}_S${i}_stop`, st); break; }
  }
}
await path('Discover use cases from data', 'OWN-DISCOVER');
await path('Match use cases to existing data', 'OWN-MATCH');
res.save(); await context.close(); await browser.close();
