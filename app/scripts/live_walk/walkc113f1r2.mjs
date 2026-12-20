// REQ-001 REQ-002 REQ-003 (Build wizard rows). Usage: --session <id>. Both viewports; Next on every step up to the last, never Build.
// Per step it records the label, the decisions on screen (radio groups, selects, switches, checkbox groups, free-text fields) and a screenshot; the verdict per row is read from those facts.
import { args, launch, openContext, settle, results, mark, since, stepMoved, APP } from './walklib.mjs';

const a = args(); const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walkc113f1r2', session });
const browser = await launch();
const LAST = /(^|\d\. )(Review & build|Build)$/;

const facts = (dlg) => dlg.evaluate((root) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const radios = [...root.querySelectorAll('input[type=radio],[role=radio]')].filter(vis);
  const names = new Set(radios.map((r) => r.getAttribute('name') || r.closest('[role=radiogroup]')?.getAttribute('aria-label') || r.closest('[role=radiogroup]')?.id || 'g'));
  return {
    radioGroups: names.size,
    selects: [...root.querySelectorAll('select,[role=combobox]')].filter(vis).length,
    switches: [...root.querySelectorAll('[role=switch]')].filter(vis).length,
    checkboxes: [...root.querySelectorAll('input[type=checkbox],[role=checkbox]')].filter(vis).length,
    textareas: [...root.querySelectorAll('textarea')].filter(vis).length,
    textInputs: [...root.querySelectorAll('input[type=text],input:not([type])')].filter(vis).length,
    headings: [...root.querySelectorAll('h1,h2,h3,legend')].filter(vis).map((h) => h.innerText.trim().slice(0, 60)),
  };
});

for (const mode of ['standard', 'advanced']) for (const vp of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  const W = vp === 'desktop' ? '1440x900' : '1280x800';
  const r = { id: `c113f1r2_${mode}_${vp}`, mode, viewport: W, steps: [], failures: [] };
  const m = mark(log);
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    await page.getByRole('button', { name: /^(Build|Rebuild) MVP/ }).first().click();
    const dlg = page.locator('[role=dialog]').first();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    const current = () => page.locator('[data-wizard-header] [aria-current="step"]').first().innerText().then((t) => t.replace(/\s+/g, ' ').trim()).catch(() => '');
    if (mode === 'advanced') { await dlg.getByRole('radio', { name: /Advanced MVP build settings/ }).first().check(); await page.waitForTimeout(1500); }
    r.pills = await page.locator('[data-wizard-header] li').allInnerTexts().then((l) => l.map((t) => t.replace(/\s+/g, ' ').trim())).catch(() => []);
    for (let k = 0; k < 24; k++) {
      const here = await current();
      const f = await facts(dlg);
      const text = (await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 500);
      const shot = `shots/${mode}_step${String(k + 1).padStart(2, '0')}_${vp}.png`;
      await page.screenshot({ path: `${out}/${shot}` }).catch(() => {});
      r.steps.push({ n: k + 1, label: here, ...f, shot, text });
      if (LAST.test(here)) break;
      const perm = page.locator('[data-permission-dialog]');
      if (await perm.count()) { await perm.first().getByRole('button', { name: /^(Close|×)$/ }).first().click().catch(() => page.keyboard.press('Escape')); await page.waitForTimeout(800); }
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => {}); await page.waitForTimeout(1500); }
      if (/Data & results/.test(here)) { // a person picks where the result table lives; take the recommended place
        const own = dlg.getByRole('radio', { name: /go\/inspire database schema/ }).first();
        r.resultPlace = { radioFound: await own.count(), checkedBefore: await own.isChecked().catch(() => null) };
        if (r.resultPlace.radioFound) await own.check().catch(() => {});
        await page.waitForTimeout(1500);
      }
      const n = dlg.getByRole('button', { name: /^Next/ }).first();
      for (let w = 0; w < 30 && (await n.isDisabled().catch(() => false)); w++) await page.waitForTimeout(2000);
      const dlgText = () => dlg.innerText().then((t) => t.replace(/\s+/g, ' ')).catch(() => '');
      const before = { label: here, text: await dlgText() };
      await n.click();
      for (let w = 0; w < 40 && !stepMoved(before, { label: await current(), text: await dlgText() }); w++) await page.waitForTimeout(1500);
      if (!stepMoved(before, { label: await current(), text: await dlgText() })) {
        r.stuck = { label: here, nextDisabled: await n.isDisabled().catch(() => null), alerts: await dlg.locator('[role=alert],[data-wizard-error],[aria-invalid=true]').allInnerTexts().catch(() => []), tail: (await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 2200) };
        r.failures.push(`Next on "${here}" did not move on`); break;
      }
    }
    // last page: vibes box and options list
    await page.waitForTimeout(4000);
    r.last = await current();
    r.lastPage = await page.evaluate(() => {
      const vh = window.innerHeight; const dlg = document.querySelector('[role=dialog]');
      const ta = [...dlg.querySelectorAll('textarea')].filter((e) => e.getBoundingClientRect().width > 2);
      const box = ta[0]; const br = box ? box.getBoundingClientRect() : null;
      const scrollers = [...dlg.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 20; })
        .map((e) => ({ tag: e.tagName, cls: String(e.className).slice(0, 60), sh: e.scrollHeight, ch: e.clientHeight }));
      return { vh, vibesBox: !!box, vibesLabel: box ? (box.getAttribute('aria-label') || box.placeholder || '').slice(0, 80) : '', vibesTop: br && Math.round(br.top), vibesBottom: br && Math.round(br.bottom), vibesInView: !!br && br.top >= 0 && br.bottom <= vh, scrollers };
    });
    await page.screenshot({ path: `${out}/shots/${mode}_last_${vp}.png` }).catch(() => {});
  } catch (e) { r.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  const d = since(log, m);
  Object.assign(r, { consoleErrors: d.consoleErrors, pageErrors: d.pageErrors, badResponses: d.badResponses, failedRequests: d.failedRequests });
  res.rows.push(r); res.save();
  console.log('FACTS', JSON.stringify({ mode, vp: W, assets: r.assets, pills: r.pills, steps: r.steps.map(({ n, label, radioGroups, selects, switches, checkboxes, textareas, textInputs }) => ({ n, label, radioGroups, selects, switches, checkboxes, textareas, textInputs })), last: r.lastPage, failures: r.failures, console: d.consoleErrors.length, page: d.pageErrors.length, bad: d.badResponses }));
  await context.close();
}
await browser.close(); res.save();
