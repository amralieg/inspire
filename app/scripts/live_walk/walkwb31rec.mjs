// REQ-397 + REQ-398: record panel of a built MVP App. 397: one primary action, short secondary row, one compact Action form, one note box.
// 398: Mark done closes the panel, shows a one/two line toast with Undo and Apply to N similar; Undo reopens the panel.
// Usage: WALK_APP = the built MVP App URL. Writes rec_<viewport>.json (facts), shots/REQ-397_<vp>.png and shots/REQ-398_<vp>.png.
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';

const outDir = () => (process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : '.');
export const spec = {
  id: 'REQ-397-398',
  title: 'Record panel: one primary action, one note box; Mark done closes the panel with a toast and Undo',
  route: () => '/',
  async steps(page, a) {
    const vp = page.viewportSize()?.width;
    const net = (a.net = []);
    page.on('response', async (r) => { try { const u = new URL(r.url()); if (u.pathname.includes('/api/')) net.push({ m: r.request().method(), p: u.pathname + u.search, s: r.status(), body: (await r.text().catch(() => '')).slice(0, 400) }); } catch {} });
    await page.goto(page.url().split('#')[0], { waitUntil: 'domcontentloaded' });
    const screen = page.getByRole('button', { name: 'Screen', exact: true }).first();
    await screen.waitFor({ timeout: 60000 }).catch(() => {});
    if (await screen.count()) await screen.click();
    for (let i = 0; i < 90 && !net.some((e) => e.m === 'POST' && /\/api\/records$/.test(e.p)); i++) await page.waitForTimeout(1000);
    a.listStatus = net.find((e) => e.m === 'POST' && /\/api\/records$/.test(e.p))?.s ?? 'none';
    a.listBody = net.find((e) => e.m === 'POST' && /\/api\/records$/.test(e.p))?.body || '';
    a.app = await page.evaluate(async () => { const j = await (await fetch('/api/app')).json(); return JSON.stringify({ pages: (j.pages || []).map((p) => ({ id: p.id, records: p.records })) }).slice(0, 1500); });
    const work = page.getByRole('button', { name: 'Work the list', exact: true }).first();
    if (await work.count()) { await work.click().catch(() => {}); await page.waitForTimeout(1500); }
    // Switch to All records when the page opened One by one, so rows are clickable.
    const all = page.getByRole('button', { name: 'All records', exact: true }).first();
    if (await all.count() && await all.getAttribute('aria-pressed') !== 'true') { await all.click().catch(() => {}); await page.waitForTimeout(2000); }
    a.pageCountText = (await page.locator('main, body').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600);
    a.rowCount = await page.locator('[data-record]').count();
    const row = page.locator('[data-record]').first();
    a.rowKey = await row.getAttribute('data-record').catch(() => null);
    await row.click({ timeout: 15000 }).catch(async () => { await page.locator('tbody tr').first().click({ timeout: 15000 }).catch(() => {}); });
    const dlg = page.locator('dialog.drawer[open]').first();
    await dlg.waitFor({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(2500);
    // The Actions section renders after the record's current state loads: wait for it instead of a fixed pause.
    await dlg.locator('section[aria-label="Actions"]').first().waitFor({ timeout: 30000 }).catch(() => { a.actionsWait = 'timeout'; });
    a.panelOpen = await dlg.count();
    if (a.panelOpen) {
      a.panel = await dlg.evaluate((d) => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        const labels = [...d.querySelectorAll('section[aria-label]')].map((s) => s.getAttribute('aria-label'));
        const actions = d.querySelector('section[aria-label="Actions"]');
        const prim = [...d.querySelectorAll('button.btn--pri')].filter(vis).map((b) => b.innerText.trim());
        const primInActions = actions ? [...actions.querySelectorAll('button.btn--pri')].filter(vis).map((b) => b.innerText.trim()) : [];
        const secondary = actions ? [...actions.querySelectorAll('button')].filter(vis).filter((b) => !b.classList.contains('btn--pri')).map((b) => b.innerText.trim()) : [];
        const notes = [...d.querySelectorAll('textarea')].filter(vis).map((t) => t.name || t.getAttribute('aria-label') || 'textarea');
        const form = d.querySelector('form.act-form');
        const formFields = form ? [...form.querySelectorAll('input,select,textarea')].filter(vis).map((i) => i.name || i.type) : [];
        return { labels, prim, primInActions, secondary, notes, formFields, text: d.innerText.replace(/\s+/g, ' ').slice(0, 700) };
      });
      await page.screenshot({ path: `${outDir()}/shots/REQ-397_${vp}.png` }).catch((e) => { a.shotErr = e.message; });
      // Mark done: the primary action of the Actions section.
      const done = dlg.locator('[data-act="done"]').first();
      a.hasDone = await done.count();
      if (a.hasDone) {
        const netAt = net.length;
        await page.evaluate(() => { window.__toasts = []; window.__t0 = performance.now(); new MutationObserver(() => { const t = document.querySelector('.toast'); const s = t ? `${t.className}|${t.innerText.replace(/\s+/g, ' ')}|in:${t.closest('dialog') ? 'dialog' : 'body'}` : 'none'; const last = window.__toasts[window.__toasts.length - 1] || ''; if (last.replace(/^@\d+ /, '') !== s) window.__toasts.push(`@${Math.round(performance.now() - window.__t0)} ${s}`); }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); });
        await done.click();
        a.toastSeen = null;
        a.pollTrace = []; for (let i = 0; i < 20 && !a.toastSeen; i++) { await page.waitForTimeout(250); a.pollTrace.push(await page.locator('.toast').count()); const t = page.locator('.toast .toast-t').first(); if (await t.count()) { a.toastSeen = { text: (await t.innerText()).trim(), actions: await page.locator('.toast .toast-a button').allInnerTexts(), box: await page.locator('.toast').first().boundingBox(), lineH: await t.evaluate((e) => parseFloat(getComputedStyle(e).lineHeight) || 20) }; } }
        a.closedAfterDone = false;
        for (let i = 0; i < 20 && !a.closedAfterDone; i++) { a.closedAfterDone = !(await page.locator('dialog.drawer[open]').count()); if (!a.closedAfterDone) await page.waitForTimeout(250); }
        await page.screenshot({ path: `${outDir()}/shots/REQ-398_${vp}.png` }).catch((e) => { a.shotErr = e.message; });
        a.toastLog = await page.evaluate(() => window.__toasts || []);
        a.actNet = net.slice(netAt).filter((e) => e.m !== 'GET').map((e) => `${e.m} ${e.p.slice(0, 50)} ${e.s} ${e.body.slice(0, 160)}`);
        const undo = page.locator('.toast .toast-a button', { hasText: 'Undo' }).first();
        if (await undo.count()) { await undo.click().catch(() => {}); await page.waitForTimeout(3000); a.reopenedAfterUndo = !!(await page.locator('dialog.drawer[open]').count()); }
      }
    }
  },
  async expect(page, a) {
    const c = checks();
    const vp = page.viewportSize()?.width;
    writeFileSync(`${outDir()}/rec_${vp}.json`, JSON.stringify(a, null, 1));
    c.ok(a.listStatus === 200, `work-list request: ${a.listStatus}`);
    c.ok(a.panelOpen, `record panel did not open (rows ${a.rowCount})`);
    const p = a.panel || {};
    // REQ-397
    c.ok((p.primInActions || []).length === 1, `REQ-397 primary buttons in Actions: ${JSON.stringify(p.primInActions)}`);
    c.ok((p.secondary || []).length <= 5, `REQ-397 secondary row not short: ${JSON.stringify(p.secondary)}`);
    c.ok((p.notes || []).length === 1, `REQ-397 note boxes: ${JSON.stringify(p.notes)}`);
    c.ok((p.formFields || []).some((n) => /owner/.test(n)) && (p.formFields || []).some((n) => /due/.test(n)) && (p.formFields || []).some((n) => /note/.test(n)), `REQ-397 compact form fields: ${JSON.stringify(p.formFields)}`);
    // REQ-398
    c.ok(a.hasDone, 'REQ-398 no Mark done button in the panel');
    c.ok(a.closedAfterDone, 'REQ-398 panel still open after Mark done');
    c.ok(a.toastSeen && /done/i.test(a.toastSeen.text), `REQ-398 toast: ${JSON.stringify(a.toastSeen)}`);
    if (a.toastSeen?.box) c.ok(a.toastSeen.box.height <= a.toastSeen.lineH * 2.6, `REQ-398 toast wraps over two lines: height ${a.toastSeen.box.height} line ${a.toastSeen.lineH}`);
    c.ok((a.toastSeen?.actions || []).includes('Undo'), `REQ-398 toast actions: ${JSON.stringify(a.toastSeen?.actions)}`);
    c.ok(a.reopenedAfterUndo, 'REQ-398 Undo did not reopen the panel');
    return c.failures;
  },
};
main(spec, import.meta.url);
