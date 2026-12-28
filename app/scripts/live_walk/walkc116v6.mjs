// c116v6 read-only walk of the Inspire App itself (App B): value wizard layout (REQ-650), font sizes (REQ-653), customer-factors step before the formula is final (REQ-782),
// and the first-start "Make it yours" questions with Settings (REQ-543). Failures are prefixed with the REQ id; shots/REQ-<n>_<viewport>.png. Reads only: never presses Accept and save.
// Usage: [--session <run id>].
import { plural } from '../../backend/lib/plural.js';
import { checks, main } from './rowwalk.mjs';
import { openValueDialog, eachPage } from './walkValueDialog.mjs';

async function openFinishedReview(page, a) {
  const base = page.url().split('#')[0];
  if (a.session) { await page.goto(`${base}#/review/${encodeURIComponent(a.session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); return; }
  await page.goto(`${base}#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const rows = page.locator('[data-run-row]');
  await rows.first().waitFor({ timeout: 45000 });
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    const txt = (await rows.nth(i).innerText()).toLowerCase();
    if (/running|queued|planned|deferred|failed/.test(txt)) continue;
    await rows.nth(i).click();
    await page.getByRole('button', { name: 'Open', exact: true }).last().click();
    if (await page.locator('[data-use-case-row]').first().waitFor({ timeout: 25000 }).then(() => true, () => false)) { console.log('RUN_URL', page.url().split('#')[1]); return; }
    await page.goto(`${base}#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await rows.first().waitFor({ timeout: 45000 }).catch(() => {});
  }
  throw new Error(`no finished run opens a review (${n} rows)`);
}

export const spec = {
  id: 'c116v6', title: 'Value wizard layout, fonts, customer factors; Make it yours', needs: [],
  route: () => '/#/runs',
  async steps(page, a) {
    const vp = page.viewportSize().width; a.m = { vp, build: await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop())) };
    a.m.pages = []; let shotted = false;
    try {
    await openFinishedReview(page, a);
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    const d = await openValueDialog(page, a);
    await eachPage(page, d, async (dd, name) => {
      const m = await dd.evaluate((root) => {
        const body = (root.querySelector('[data-wizard-body]') || root).getBoundingClientRect(); const dlg = root.getBoundingClientRect();
        const c = root.querySelector('[data-value-charts]');
        const q = [...root.querySelectorAll('[data-step-question]')];
        const small = [...root.querySelectorAll('*')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => `${e.tagName}:${e.textContent.trim().slice(0, 24)}:${getComputedStyle(e).fontSize}`);
        const kids = [...(root.querySelector('[data-wizard-body]') || root).children].filter((e) => e.offsetParent);
        const rightGap = kids.length ? Math.round(body.right - Math.max(...kids.map((e) => e.getBoundingClientRect().right))) : null;
        const out = { dlgW: Math.round(dlg.width), bodyW: Math.round(body.width), rightGap, questions: q.length, qSize: q[0] ? parseFloat(getComputedStyle(q[0]).fontSize) : 0, small: small.slice(0, 5), hasCharts: !!c };
        if (c) { const cb = c.getBoundingClientRect(); out.chartFill = Math.round(cb.width / body.width * 100) / 100; out.chartRightGap = Math.round(body.right - Math.max(...[...c.querySelectorAll('[data-chart-kind]')].map((e) => e.getBoundingClientRect().right))); }
        return out;
      });
      a.m.pages.push({ name, ...m });
      await page.screenshot({ path: `${a.out}/shots/REQ-650_${name.replace(/\W+/g, '_')}_${vp}.png` }).catch(() => {});
      if (/factor/i.test(name) && !shotted) { shotted = true; await page.screenshot({ path: `${a.out}/shots/REQ-782_${vp}.png` }).catch(() => {}); a.m.factorsText = (await dd.innerText()).replace(/\s+/g, ' ').slice(0, 600); }
    });
    } catch (e) { a.m.openError = String(e.message).split('\n')[0].slice(0, 200); }
    // REQ-543: the first-start questions (?onboard=1 asks them in an automated browser).
    const base = page.url().split('#')[0].replace(/\/$/, '');
    await page.goto(`${base}/?onboard=1`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000);
    const dlg = page.locator('[data-onboarding] [role=dialog][aria-label="Make it yours"]');
    a.m.onboard = { open: await dlg.count() > 0, text: (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300) };
    await page.screenshot({ path: `${a.out}/shots/REQ-543_${vp}.png` }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks(); const m = a.m || {}; const pages = m.pages || [];
    c.ok(pages.length >= 3, `REQ-650/653/782 BLOCKED: ${m.openError || ''} too few wizard pages seen: ${pages.map((p) => p.name).join(' | ')}`);
    for (const p of pages) {
      c.ok(p.rightGap === null || p.rightGap <= 48, `REQ-650: ${p.name}: ${p.rightGap}px empty right of the content in a ${p.bodyW}px body (dialog ${p.dlgW}px)`);
      if (p.hasCharts) c.ok(p.chartFill >= 0.9 && p.chartRightGap <= 48, `REQ-650: ${p.name}: charts fill ${p.chartFill}, right gap ${p.chartRightGap}px`);
      c.ok(p.questions === 1 && p.qSize >= 16, `REQ-653: ${p.name}: ${plural(p.questions, 'question')} at ${p.qSize}px, want 1 at >= 16px`);
      c.ok(!p.small.length, `REQ-653: ${p.name}: text under 14px: ${p.small.join(', ')}`);
    }
    const names = pages.map((p) => p.name); const fi = names.findIndex((n) => /customer factors|your factors|factor/i.test(n));
    c.ok(fi >= 0, `REQ-782: no customer-factors step; steps are ${names.join(' | ')}`);
    c.ok(fi < 0 || fi < names.length - 1, `REQ-782: the factors step is the last step, not before finalising: ${names.join(' | ')}`);
    c.ok(fi < 0 || /add|name/i.test(m.factorsText || ''), `REQ-782: the factors step has no way to add a factor: ${m.factorsText}`);
    c.ok(!!(m.onboard && m.onboard.open), `REQ-543: no "Make it yours" dialog on the Inspire App (?onboard=1): ${m.onboard && m.onboard.text}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
