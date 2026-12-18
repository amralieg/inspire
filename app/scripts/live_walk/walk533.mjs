// REQ-533: the record drawer in a built MVP App: headline, <= 40 words before the first chart, "How sure is this?" collapsed, queue "k of n". Read-only: never presses Done/Snooze/Skip.
// Usage: --uc-pages p1,p2 (optional page ids; default: every page link of the App). Each screen records the page walked and the measured values.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-533', title: 'Record story drawer: headline, chart before 40 words, How sure collapsed, queue k of n', needs: [],
  route: () => '/#/',
  async steps(page, a) {
    await page.waitForTimeout(4000);
    await page.getByRole('button', { name: /^Screen$/ }).first().click({ timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const hrefs = await page.$$eval('a[href^="#/"]', (l) => [...new Set(l.map((e) => e.getAttribute('href')))]);
    const ids = a['uc-pages'] ? String(a['uc-pages']).split(',') : [...new Set(hrefs.map((h) => decodeURIComponent(h.replace(/^#\//, '').split(/[/?]/)[0])).filter(Boolean))];
    a._tried = [];
    for (const id of ids.slice(0, 12)) {
      await page.evaluate((h) => { window.location.hash = h; }, `#/${encodeURIComponent(id)}/work?tab=all`);
      await page.waitForTimeout(3500);
      a._tried.push(id);
      if (await page.locator('[data-story]').count()) { a._page = id; return; }
      for (const sel of ['button:has-text("Start working")', 'main table tbody tr', '[data-start-work]', 'button:has-text("One by one")', 'button:has-text("Work the list")']) { const b = page.locator(sel).first(); if (await b.count()) { await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click({ timeout: 5000 }).catch((e) => a._tried.push('clickfail:' + sel)); await page.waitForTimeout(4500); if (await page.locator('[data-story]').count()) break; } }
      if (await page.locator('[data-story]').count()) { a._page = id; return; }
      for (const k of ['322', '929', '52']) { await page.evaluate((h) => { window.location.hash = h; }, `#/${encodeURIComponent(id)}/work?tab=all&rec=${k}`); await page.waitForTimeout(4000); a._tried.push('rec' + k); if (await page.locator('[data-story]').count()) { a._page = id + ' rec=' + k; return; } }
      const nm = page.getByText(/zone_\d+ trip \d+/).first(); if (await nm.count()) { await nm.click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(3500); if (await page.locator('[data-story]').count()) { a._page = id + ' name'; return; } }
      const row = page.locator('main tbody tr, [role=row], [data-row], .rec-row, li[data-key]').first();
      if (await row.count()) { await row.click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(2500); }
      if (await page.locator('[data-story]').count()) { a._page = id; return; }
    }
  },
  async expect(page, a) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-story]'), `no record story drawer on pages tried: ${(a._tried || []).join(',')}`, 8000))) {
      const t = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
      c.failures.push(`page text: ${t}`); c.failures.push(`buttons: ${(await page.$$eval('button,[role=tab],[role=button],a', (l) => l.map((e) => (e.textContent || '').trim().slice(0, 25)).filter(Boolean).slice(0, 40))).join(' | ')}`); c.failures.push(`dataattrs: ${await page.evaluate(() => { const n = new Set(); document.querySelectorAll('*').forEach((e) => Object.keys(e.dataset).forEach((k) => n.add(k))); return [...n].join(',').slice(0, 900); })}`); await page.evaluate(() => window.scrollTo(0, 99999)); await page.waitForTimeout(1500); c.failures.push(`rows: ${await page.evaluate(() => [...document.querySelectorAll('tr,[role=row],[role=listitem],li')].slice(0, 6).map((e) => e.tagName + '.' + String(e.className).slice(0, 30) + ':' + (e.textContent || '').trim().slice(0, 40)).join(' | '))}`);
      c.failures.push(`hash: ${await page.evaluate(() => location.hash)}`); return c.failures;
    }
    const m = await page.evaluate(() => {
      const s = document.querySelector('[data-story]');
      const head = s.querySelector('[data-story-head]')?.textContent.trim() || '';
      const chart = s.querySelector('svg:not([aria-hidden=true]), .st-bridge, .st-strip, .st-trend, [class*=st-chart]');
      let words = 0;
      for (const n of s.children) { if (n === chart || n.contains(chart) || n.matches?.('svg') || n.querySelector?.('svg:not(.st-arrow)')) break; if (n.matches('.st-head, .st-lead')) words += (n.textContent.match(/\S+/g) || []).length; }
      const d = s.querySelector('details[data-evidence]');
      const q = document.querySelector('[data-queue]')?.textContent.trim() || '';
      const wk = document.querySelector('[data-work-k]')?.textContent.trim() || '';
      return { head, hasChart: !!chart, words, sureOpen: d ? d.open : null, sureSummary: d?.querySelector('summary')?.textContent.trim() || '', queue: q, workK: wk };
    });
    a._m = m; console.log('MEASURED ' + JSON.stringify(m));
    c.ok(m.head.length > 0, 'no headline in [data-story-head]');
    c.ok(m.hasChart, 'no chart (bridge/strip/trend) in the story');
    c.ok(m.words <= 40, `words before the first chart: ${m.words} (> 40)`);
    c.ok(m.sureOpen === false, `"How sure is this?" not collapsed: open=${m.sureOpen}`);
    c.ok(/^How sure is this\?/.test(m.sureSummary), `summary text: ${m.sureSummary}`);
    c.ok(/\d+ of \d+/.test(m.queue + ' ' + m.workK), `no "k of n" queue progress: queue="${m.queue}" workK="${m.workK}"`);
    return c.failures;
  },
};
main(spec, import.meta.url);
