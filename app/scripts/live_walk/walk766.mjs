// REQ-766: in a built MVP App the work page opens One by one (Page.jsx focusBar, shown when the page has a focus_spec), steps Next/Back/Skip item, and Mark done moves to the next item.
// Usage: WALK_APP = the built MVP App URL; optional --page PAGE_ID. A missing control is FAIL.
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
const wizard = (p) => p.locator('section[data-focus]');
const btn = (p, name) => p.getByRole('button', { name, exact: true });
const count = (p) => p.locator('[data-focus-count]').first().innerText().then((t) => t.trim()).catch(() => '');
export const spec = {
  id: 'REQ-766',
  title: 'One by one mode and Mark done in the built MVP App',
  route: (a) => '/',
  async steps(page, a) {
    // Network capture: status and body (first 600 chars) of every /api call, written to net_<viewport>.json so a 4xx names its reason.
    const net = (a.net = []);
    page.on('response', async (r) => { try { const u = new URL(r.url()); if (u.pathname.includes('/api/')) net.push({ m: r.request().method(), p: u.pathname + u.search, s: r.status(), body: (await r.text().catch(() => '')).slice(0, 600) }); } catch (e) { /* page closed */ } });
    let pid = a.page;
    if (!pid) { const j = await page.evaluate(async () => (await fetch('/api/app')).json()); pid = j.pages?.[0]?.id; a.pid = pid; a.pages = (j.pages || []).map((p) => `${p.id}:${p.focus_spec ? 'focus' : 'nofocus'}`).join(','); }
    // Open the work list the way a user does (the Work the list button); wait on the work-list request (POST /api/records), not a fixed timeout.
    // Reload with the capture attached, so the first calls are recorded too; the page may open on its Genie panel, so press Screen first.
    await page.goto(page.url().split('#')[0], { waitUntil: 'domcontentloaded' });
    const screen = page.getByRole('button', { name: 'Screen', exact: true }).first();
    await screen.waitFor({ timeout: 60000 }).catch(() => {});
    if (await screen.count()) await screen.click();
    // The page has loaded when steps start, so the request is already in the capture; poll it (up to 90s) rather than sleeping a fixed time.
    for (let i = 0; i < 90 && !net.some((e) => e.m === 'POST' && /\/api\/records$/.test(e.p)); i++) await page.waitForTimeout(1000);
    a.listStatus = net.find((e) => e.m === 'POST' && /\/api\/records$/.test(e.p))?.s ?? 'no work-list request in 90s';
    const open = page.getByRole('button', { name: 'Work the list', exact: true }).first();
    await open.waitFor({ timeout: 60000 }).catch(() => {});
    if (await open.count()) { await open.click(); a.clickedWorkList = true; await page.waitForTimeout(1500); }
    // A large queue defaults to All records (resolveWorkMode auto); the focusBar toggle is how One by one is entered, so press it when it is not already pressed.
    const toggle = page.getByRole('button', { name: 'One by one', exact: true }).first();
    await toggle.waitFor({ timeout: 90000 }).catch(() => {});
    // The toggle reads pressed while the queue size is still unknown; once the rows load, a large queue flips the page to All records (Page.jsx workMode). Wait for that to settle (wizard shown, or All records pressed) before reading the toggle.
    await page.locator('section[data-focus], [data-focus-summary], [data-focus-mode] button[aria-pressed="true"]:text-is("All records")').first().waitFor({ timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(1500);
    a.dbg = { toggles: await toggle.count(), pressed: await toggle.getAttribute('aria-pressed').catch(() => null), visible: await toggle.isVisible().catch(() => null) };
    if (await toggle.count() && await toggle.getAttribute('aria-pressed') !== 'true') { await toggle.click(); await page.waitForTimeout(2000); a.clickedToggle = true; a.dbg.after = await toggle.getAttribute('aria-pressed').catch(() => null); }
    await wizard(page).waitFor({ timeout: 45000 }).catch(() => {});
    // Diagnostic: what the work area shows when the wizard is absent (loading note, error, 'Nothing needs you'), and the page's queue rule.
    a.dbg.area = (await page.locator('.focus-note, [data-focus-summary]').first().innerText().catch(() => 'none')).slice(0, 160);
    a.dbg.queue = await page.evaluate(async (id) => { const j = await (await fetch('/api/app')).json(); return JSON.stringify(j.pages?.find((p) => p.id === id)?.focus_spec?.queue || null).slice(0, 200); }, pid).catch(() => 'n/a');
    a.first = await count(page);
    if (await btn(page, 'Next').count()) { await btn(page, 'Next').click(); await page.waitForTimeout(800); a.stepAfterNext = await page.locator('[data-focus-step]').getAttribute('data-step-id'); await btn(page, 'Back').click(); await page.waitForTimeout(800); }
    // Press each compare mode the step offers, so the compare request (and its status and body) is captured.
    for (const m of ['Population', 'Cohort', 'History']) { const b = btn(page, m); if (await b.count()) { await b.click().catch(() => {}); await page.waitForTimeout(2500); a.compareModes = `${a.compareModes || ''}${m} `; } }
    // A focus spec may name its own decide choices (the page then shows no 'Mark done'); the first choice of the decide group is the same step then.
    let done = btn(page, 'Mark done');
    if (!await done.count()) { done = page.locator('[data-focus-decide] button').first(); a.decideLabel = (await done.innerText().catch(() => '')).split('\n')[0].trim(); }
    if (await done.count()) {
      const keyOf = () => page.locator('[data-focus-item]').first().getAttribute('data-key').catch(() => null);
      a.keyBefore = await keyOf(); const netAt = net.length;
      await done.click(); await page.waitForTimeout(800);
      a.trace = [];
      for (const ms of [0, 700, 1500, 3000]) { await page.waitForTimeout(ms); a.trace.push({ ms, count: await count(page), key: await keyOf(), alert: (await page.locator('.focus-note[role=alert]').first().innerText().catch(() => '')).slice(0, 120) }); }
      a.actNet = net.slice(netAt).filter((e) => e.m !== 'GET' || /records|summary|counter/.test(e.p)).map((e) => `${e.m} ${e.p.slice(0, 60)} ${e.s} ${(e.p.includes('act') ? e.body : '').slice(0, 160)}`);
      // A choice that needs a note (assign, reason, snooze date) opens a form first (Focus.jsx Decide); fill it and confirm, which is what a person does.
      const form = page.locator('[data-focus-note]');
      if (await form.count()) {
        const input = form.locator('input').first();
        await input.fill(await input.getAttribute('type') === 'date' ? new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10) : 'walk766');
        a.noteForm = true; await form.getByRole('button', { name: 'Confirm', exact: true }).click();
      }
      await page.waitForTimeout(4000); a.second = await count(page);
    }
  },
  async expect(page, a) {
    const c = checks();
    writeFileSync(`${process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : '.'}/net_${page.viewportSize()?.width}.json`, JSON.stringify(a.net || [], null, 1));
    c.ok(a.listStatus === 200, `work-list request: ${a.listStatus}`);
    c.ok(await wizard(page).count(), `no One by one wizard on the work page (pages: ${a.pages || a.page}; ${JSON.stringify({ listStatus: a.listStatus, clickedWorkList: a.clickedWorkList, clickedToggle: a.clickedToggle, dbg: a.dbg, modes: a.compareModes, decide: a.decideLabel, noteForm: a.noteForm })})`);
    c.ok(/^Item 1 of \d+$/.test(a.first || ''), `count before ${JSON.stringify(a.first)}`);
    c.ok(await page.getByRole('button', { name: 'One by one', exact: true }).getAttribute('aria-pressed').catch(() => null) === 'true', 'One by one is not pressed');
    c.ok(a.stepAfterNext && a.stepAfterNext !== 's1', `Next did not move the step (${a.stepAfterNext})`);
    // The Open tab drops a decided record, so the next item is either "Item 2 of N" (kept in the queue) or "Item 1 of N-1" (left it).
    const at = (t) => (/^Item (\d+) of (\d+)$/.exec(t || '') || []).slice(1).map(Number);
    const [i1, n1] = at(a.first); const [i2, n2] = at(a.second);
    c.ok(i2 === i1 + 1 || (i2 === i1 && n2 === n1 - 1), `Mark done did not move to the next item (${JSON.stringify(a.first)} -> ${JSON.stringify(a.second)}; clicked ${JSON.stringify(a.decideLabel || "Mark done")}, note form ${!!a.noteForm}; keyBefore ${a.keyBefore}; trace ${JSON.stringify(a.trace)}; net ${JSON.stringify(a.actNet)})`);
    return c.failures;
  },
};
main(spec, import.meta.url);
