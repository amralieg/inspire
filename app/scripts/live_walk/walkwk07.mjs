// wk07 (REQ-101): a failed build shows the plain reason and the options (Try again, Switch technique, Build it without the App, Ask Genie, Report this failure).
// Records the served entry asset hash so the walk proves the build under test. Args: --built <entry hash>.
import { checks, main } from './rowwalk.mjs';
const OPTIONS = ['Switch technique', 'Build it without the App', 'Ask Genie to fix it my way', 'Report this failure'];
const text = async (page, n = 1500) => (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, n);
export const spec = {
  id: 'REQ-101', title: 'Failed build: plain reason and options', needs: [],
  route: () => '/#/start',
  async steps(page, a) {
    a.trace = [];
    await page.locator('[data-run]').first().waitFor({ timeout: 30000 });
    const failed = page.locator('[data-run]').filter({ has: page.locator('[data-run-chip="mvps_failed"]', { hasText: /^\s*[1-9]/ }) }).first();
    // The failed chip is drawn on every run card, with a 0 when nothing failed (reviewFigures.js), so only a card whose chip counts 1 or more has a failed build.
    // The run figures load after the cards are drawn (wk07r7 runs 693762829977015 and 246229779044717 counted the chips before they held numbers), so wait for a chip above 0.
    await failed.waitFor({ timeout: 90000 }).catch(() => {});
    let sid = null;
    if (await failed.count()) sid = await failed.getAttribute('data-run');
    else {
      // The start page lists only the latest runs; a run with a failed build can be older. The portfolio keeps every run in a map keyed by session id, so open the first one that counts a failed build.
      const chips = await page.locator('[data-run-chip="mvps_failed"]').allInnerTexts().catch(() => []);
      sid = await page.evaluate(async () => {
        const r = await fetch('/api/inspire/portfolio', { credentials: 'include' });
        const j = await r.json().catch(() => null);
        const all = j?.sessions ? (Array.isArray(j.sessions) ? j.sessions : Object.entries(j.sessions).map(([k, v]) => ({ session_id: k, ...v }))) : [];
        const hit = all.find((x) => Number(x.mvps_failed) > 0);
        return hit ? String(hit.session_id) : null;
      }).catch(() => null);
      a.trace.push(`no start-page card has a failed-builds chip above 0 after 90 s (cards ${await page.locator('[data-run]').count()}, chips ${JSON.stringify(chips.slice(0, 12))}); portfolio run with a failed build: ${sid}`);
      if (!sid) throw new Error(a.trace.join(' | '));
      await page.goto(new URL(`/#/review/${sid}`, page.url()).href);
    }
    if (await failed.count()) { await failed.click(); a.trace.push(`clicked the run card with a failed-builds chip (run ${sid})`); }
    if (sid && !page.url().includes(sid)) { await page.goto(new URL(`/#/review/${sid}`, page.url()).href); a.trace.push(`card click landed elsewhere, opened run ${sid} directly`); }
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    // A Review row carries no data-implement-status (only the Build page badge does); a failed build shows as the row's "Rebuild MVP" button (UseCaseRow.buildCell). The MVP history loads after the rows, so wait for it.
    const failedRows = page.locator('[data-use-case-row]').filter({ has: page.getByRole('button', { name: /Rebuild MVP/ }) });
    await failedRows.first().waitFor({ timeout: 40000 }).catch(() => {});
    const row = failedRows.first();
    a.trace.push(`use case rows: ${await page.locator('[data-use-case-row]').count()}, failed rows: ${await failedRows.count()}, url ${page.url()}`);
    if (!(await failedRows.count())) {
      // The chip said failed but no row does: record what the two sources hold (ids and statuses only) so the mismatch is read from data.
      a.trace.push('DIAG ' + JSON.stringify(await page.evaluate(async (sid) => {
        const seen = performance.getEntriesByType('resource').map((e) => e.name);
        const pick = (part) => seen.filter((u) => u.includes(part)).pop();
        const get = async (u) => { if (!u) return null; const r = await fetch(u, { credentials: 'include' }); const j = await r.json().catch(() => null); return j && typeof j === 'object' ? Object.assign(j, { __status: r.status }) : { __status: r.status }; };
        const [hist, port] = await Promise.all([get(pick('/implement/history')), get(pick('/api/inspire/portfolio'))]);
        // The portfolio keeps its runs in a map keyed by session id (backend portfolioView), not an array.
        const mapped = port?.sessions && !Array.isArray(port.sessions) ? port.sessions[sid] : null;
        const list = Array.isArray(port?.sessions) ? port.sessions.filter((s) => String(s.session_id) === String(sid)) : (mapped ? [mapped] : []);
        const mine = list.map((s) => ({ mvps_failed: s.mvps_failed, mvps_started: s.mvps_started, mvps_live: s.mvps_live }));
        return {
          histStatus: hist?.__status, histKeys: hist ? Object.keys(hist) : null, portStatus: port?.__status, portSessionIds: port?.sessions && !Array.isArray(port.sessions) ? Object.keys(port.sessions).slice(0, 5) : null,
          history: (hist?.latest || []).map((r) => [r.use_case_id, r.status, r.spec_version]),
          portfolioRun: mine, portfolioKeys: port ? Object.keys(port) : null, historyUrl: pick('/implement/history') || null,
          rowKeys: [...document.querySelectorAll('[data-use-case-row]')].map((r) => r.getAttribute('data-row-key')),
        };
      }, sid)).slice(0, 1500));
    }
    await row.waitFor({ timeout: 20000 });
    a.rowText = (await row.innerText()).replace(/\s+/g, ' ').slice(0, 200);
    await row.locator('[data-row-name]').first().click();
    a.trace.push('opened the failed use case');
    // The row name opens the Review drawer (chip "MVP FAILED", button "Open MVP"); the plain reason and options live on the Build page, which "Open MVP" opens (ledger REQ-101).
    const openMvp = page.locator('button', { hasText: /^\s*Open MVP\s*$/ }).last();
    await openMvp.waitFor({ timeout: 15000 }).then(async () => { await openMvp.click(); a.trace.push('clicked Open MVP in the use case drawer: ' + page.url()); }).catch(() => a.trace.push('no Open MVP button in the drawer'));
    await page.locator('section[aria-label="Build failed"]').first().waitFor({ timeout: 45000 }).catch(() => a.trace.push('no Build failed section after open: ' + page.url()));
  },
  async expect(page, a) {
    const c = checks();
    const entry = await page.evaluate(() => [...document.scripts].map((s) => s.src).find((s) => /\/assets\/index-/.test(s)) || '');
    const served = (entry.match(/index-([^./]+)\.js/) || [])[1] || '';
    c.ok(!a.built || served === a.built, `served entry hash ${served} != built ${a.built}`);
    a.served = served;
    const banner = page.locator('section[aria-label="Build failed"]').first();
    if (await c.visible(banner, 'no "Build failed" banner on a use case whose build failed ' + JSON.stringify(a.trace) + ' ' + (await text(page, 900)))) {
      const t = (await banner.innerText()).replace(/\s+/g, ' ');
      c.ok(/The build (failed|stopped)/.test(t), `banner heading missing: ${t.slice(0, 200)}`);
      c.ok(/Step:|failed:|because|could not|stopped/i.test(t) && t.length > 40, `banner gives no plain reason: ${t.slice(0, 300)}`);
      const body = await text(page, 20000);
      c.ok(/Try again|Rebuild/.test(body), 'no Try again / Rebuild action');
      for (const o of OPTIONS) c.ok(body.includes(o), `option missing: ${o}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
