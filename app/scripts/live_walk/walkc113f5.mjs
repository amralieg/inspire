// c113f5 feature rows (Amr's own asks), one spec per row, chosen with --req 019|022|024.
// REQ-019: a use case card with a built MVP shows "Open MVP" plus one link per built asset (Open App, Open Dashboard, ...).
// REQ-022: the MVP build wizard scopes the build to the selected columns and rows (never the whole table): the scope step lists columns and a row filter, and the build request carries them.
// REQ-024: each use case card shows value at stake and value saved, highlighted.
// Usage: walkc113f5.mjs --req 019 --session <run id> [--uc <use case id, e.g. AI178UC001>]. Read-only: the build request of REQ-022 is intercepted and aborted, nothing is built.
import { checks, main, runSpec } from './rowwalk.mjs';

const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const rowOf = (page, a) => (a.uc
  ? page.locator(`[data-use-case-row][data-row-key*="${a.uc}"]`)
  : page.locator('[data-use-case-row]').filter({ has: page.getByRole('button', { name: /Open MVP/ }) })).first();
const openReview = async (page) => { await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 }); };

export const spec019 = {
  id: 'REQ-019', title: 'Use case card: Open MVP plus a link to each built asset', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await openReview(page); },
  async expect(page, a) {
    const c = checks(); const row = rowOf(page, a);
    if (!(await c.visible(row, 'no use case card with an Open MVP button'))) return c.failures;
    await c.visible(row.getByRole('button', { name: /Open MVP/ }), 'card has no "Open MVP" button');
    const direct = await row.getByRole('button', { name: /^Open (App|Dashboard|Genie Agent|alert)/ }).allInnerTexts();
    let more = [];
    const moreBtn = row.locator('[data-row-more] button').first();
    if (await moreBtn.count()) { await moreBtn.click(); more = await page.getByRole('menuitem').allInnerTexts(); await page.keyboard.press('Escape'); }
    const links = [...direct, ...more].map((t) => t.trim());
    globalThis.__links = links;
    c.ok(links.length > 0, 'card shows Open MVP but no link to any built asset (Open App / Open Dashboard / ...)');
    c.ok(links.some((l) => /^Open App/.test(l)), `no "Open App" link on the card; links seen: ${links.join(', ') || 'none'}`);
    if (direct.length) {
      const [popup] = await Promise.all([page.waitForEvent('popup', { timeout: 15000 }).catch(() => null), row.getByRole('button', { name: new RegExp(`^${direct[0].trim()}`) }).first().click()]);
      c.ok(popup && /^https:\/\//.test(popup.url()), `"${direct[0].trim()}" opened no https page (got ${popup ? popup.url() : 'nothing'})`);
      if (popup) await popup.close();
    }
    return c.failures;
  },
};

export const spec024 = {
  id: 'REQ-024', title: 'Use case card: value at stake and value saved, highlighted', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await openReview(page); },
  async expect(page, a) {
    const c = checks(); const row = rowOf(page, a);
    if (!(await c.visible(row, 'no use case card found'))) return c.failures;
    const t = (await row.innerText()).replace(/\s+/g, ' ');
    const boxes = row.locator('[data-value-box],[data-value-badge]');
    c.ok(await boxes.count() > 0, `card has no value box; card text: ${t.slice(0, 300)}`);
    c.ok(/at stake/i.test(t), `card does not show a "value at stake" figure; card text: ${t.slice(0, 300)}`);
    c.ok(/saved/i.test(t), `card does not show a "value saved" figure; card text: ${t.slice(0, 300)}`);
    const hl = await row.locator('[data-value-amount],[data-value-headline]').evaluateAll((es) => es.map((e) => { const s = getComputedStyle(e); const b = getComputedStyle(e.closest('[data-value-box],[data-value-badge]') || e); return { txt: e.innerText.trim(), weight: s.fontWeight, size: s.fontSize, bg: b.backgroundColor }; }));
    c.ok(hl.length > 0 && hl.some((h) => Number(h.weight) >= 700 && h.bg !== 'rgba(0, 0, 0, 0)'), `no highlighted value (bold on a filled box): ${JSON.stringify(hl)}`);
    return c.failures;
  },
};

export const spec022 = {
  id: 'REQ-022', title: 'MVP build uses only the selected columns and rows', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await openReview(page);
    globalThis.__post = [];
    await page.route(/\/api\/inspire\/implement\/(submit|build|start)[^?]*$/, async (r) => { globalThis.__post.push({ url: r.request().url().split('/api')[1], body: (r.request().postData() || '').slice(0, 4000) }); await r.abort(); });
    const row = a.uc ? page.locator(`[data-use-case-row][data-row-key*="${a.uc}"]`).first() : page.locator('[data-use-case-row]').filter({ has: page.getByRole('button', { name: /Build MVP|Rebuild MVP/ }) }).first();
    await row.getByRole('button', { name: /Build MVP|Rebuild MVP|Open MVP/ }).first().click();
    await page.locator('[role=dialog], [data-scope-step]').first().waitFor({ timeout: 30000 });
    for (let i = 0; i < 8 && !(await page.locator('[data-scope-step],[data-table-scope],[data-column-pick]').count()); i++) {
      const next = page.getByRole('button', { name: /^(Next|Continue)/ }).first();
      if (!(await next.isEnabled().catch(() => false))) break;
      await next.click(); await page.waitForTimeout(2500);
    }
  },
  async expect(page) {
    const c = checks(); const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const cols = await page.getByRole('checkbox').count();
    c.ok(/column/i.test(body), `the build wizard shows no column selection; text: ${body.slice(0, 400)}`);
    c.ok(/\brows?\b|filter|window|period/i.test(body), `the build wizard shows no row selection (filter/window); text: ${body.slice(0, 400)}`);
    c.ok(cols > 0, 'the build wizard shows no column checkboxes');
    c.ok(!/all columns, all rows/i.test(body) || cols > 0, 'the scope reads "all columns, all rows" with nothing to narrow it');
    return c.failures;
  },
};

const which = arg('req');
const spec = { '019': spec019, '022': spec022, '024': spec024 }[which];
if (process.argv[1] && process.argv[1].endsWith('walkc113f5.mjs')) {
  if (!spec) throw new Error('--req 019|022|024 required');
  await runSpec(spec, process.argv.slice(2).filter((x, i, arr) => !(x === '--req' || arr[i - 1] === '--req')));
}
