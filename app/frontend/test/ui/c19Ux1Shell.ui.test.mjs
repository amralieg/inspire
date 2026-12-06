// c19 ux_1 (REQ-606, T-606-01..07): the wizard shell. Six steps from step 1 on both data choices, business and profile on Start, a fixed-size dialog with the
// stepper and heading outside the scroll area, one heading per step, no side card, and a Review & start step. The data choice buttons are the Data step's
// (lane ux_2): this file clicks [data-wiz-kind=X] wherever it shows and presses Next until the target step shows (c19_ux_iface.md nav rule).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE, WIZ_TITLE_MATCH } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales', 'sandbox'] };
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]|status of 404/.test(line));
const HEADING = { start: 'Your business', path: 'What would you like to do?', data: 'Data: which data should go/inspire use?', tree: 'Classify: what should go/inspire leave out?', links: 'Links between your tables', filters: 'Filters: focus on part of your data',
  domains: 'Domains go/inspire proposes', review: 'Review and start', usecases: 'Your use cases' };
const LABELS = ['Start', 'Path', 'Data', 'Classify', 'Links', 'Filters', 'Domains', 'Review & start'];
const MATCH_LABELS = ['Start', 'Path', 'Your use cases', ...LABELS.slice(2)];
const TABLES = ['main.sales.orders', 'main.sales.invoices'];
const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: TABLES.map((fqn) => ({ level: 'table', name: fqn.split('.')[2], fqn, in: true, reason: 'Business table', tables: 1 })) },
] }] };
const DOMAINS = { domains: [{ name: 'Orders', tables: TABLES.slice(0, 1), subdomains: [] }, { name: 'Billing', tables: TABLES.slice(1), subdomains: [] }] };

function mounts(domainsRoute = (_req, res) => res.json(DOMAINS), linksRoute = (_req, res) => res.json({ suggestions: [] })) {
  const launches = [];
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 2 }, { name: 'sales', schemas: 1, tables: 5 }] }));
    app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
    app.post('/api/relationships', linksRoute);
    app.post('/api/inspire/domains/propose', domainsRoute);
    app.post('/api/inspire/usecases/assign', (req, res) => res.json({ use_cases: (req.body.use_cases || []).map((u) => ({ ref: u.ref, domain: 'Orders', tables: TABLES, reason: 'Uses orders' })) }));
    app.post('/api/inspire/runplans/launch', (req, res) => { launches.push(req.body); res.json({ runs: (req.body.runs || []).map((r, i) => ({ session_id: i ? null : '9101', run_id: i ? null : 99, status: i ? 'waiting' : 'running' })) }); });
  };
  return { launches, mount };
}

async function openWizard(path = 'discover', size = null, domainsRoute, linksRoute) {
  const m = mounts(domainsRoute, linksRoute);
  const ui = await openUi('choose', EMPTY, '', { mount: m.mount });
  if (size) await ui.page.setViewportSize(size);
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog, m, path };
}
const stepper = async (dialog) => (await dialog.locator('ol[aria-label="Steps"] li').allInnerTexts()).map((t) => t.replace(/^\s*\d+\.\s*/, '').replace(/\s+/g, ' ').trim());
const heading = (dialog) => dialog.locator('[data-wiz-heading]');
const primary = (dialog) => dialog.getByRole('button', { name: /^(Next|Run all \d+ selected|Start matching)$/ });
const idOfHeading = async (dialog) => { const t = (await heading(dialog).first().innerText({ timeout: 8000 })).trim(); return Object.keys(HEADING).find((k) => HEADING[k] === t); };

// Does what the step needs (a path, the business name, the data choice, a picked catalog, the use cases), then presses Next. `each(id)` runs on every step.
async function walk(dialog, { path = 'discover', kind = 'find', until: stop = 'review', each = async () => {}, tick = true } = {}) {
  let seen = '';
  for (let i = 0; i < 9; i += 1) {
    await until(async () => (await idOfHeading(dialog)) !== seen && Boolean(await idOfHeading(dialog)), 'the next step shows', 15000);
    const id = await idOfHeading(dialog);
    seen = id;
    if (id === 'start' && tick) await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    if (id === 'path') await dialog.locator(`[data-wiz-path="${path}"]`).click();
    if (id === 'usecases') await dialog.getByRole('textbox', { name: 'Your use cases' }).fill('Forecast weekly demand: Predict units per store and week\nReduce customer churn');
    if (id === 'data') {
      // RC11K-K09-01 (7726d44f9): Find is the default Data choice and Match shows only the pick grid, so click a kind only when it is not already the pressed one.
      if (path !== 'match') { const k = dialog.locator(`[data-wiz-kind="${kind}"]`); if ((await k.getAttribute('aria-pressed', { timeout: 8000 })) !== 'true') await k.click({ timeout: 8000 }); }
      if (kind === 'choose' || path === 'match') await dialog.getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 });
    }
    await each(id);
    if (id === stop) return id;
    await until(async () => !(await primary(dialog).isDisabled()), `Next is on at ${id}`, 20000);
    await primary(dialog).click();
  }
  throw new Error(`never reached ${stop}`);
}

test('T-606-01: the stepper is Start, Path, Data, Classify, Links, Filters, Domains, Review & start before a path, on find, choose and match, and never changes length', async () => {
  for (const [path, kind, want] of [['discover', 'find', LABELS], ['discover', 'choose', LABELS], ['match', 'find', MATCH_LABELS]]) {
    const { ui, dialog } = await openWizard();
    try {
      if (path === 'discover' && kind === 'find') assert.deepEqual(await stepper(dialog), LABELS, 'before a path is picked');
      const seen = [];
      await walk(dialog, { path: path === 'match' ? 'match' : 'discover', kind, each: async () => { seen.push(await stepper(dialog)); } });
      assert.ok(seen.length >= 6, `${path}/${kind} walked ${seen.length} steps`);
      seen.forEach((s, i) => assert.deepEqual(s, i === 0 ? LABELS : want, `${path}/${kind}`)); // step 1 is before a path is picked
      await dialog.getByRole('button', { name: 'Back', exact: true }).click();
      assert.deepEqual(await stepper(dialog), want, 'after Back');
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

test('T-606-02: business name and saved profile show on Start only; Next from Start waits for a name (discover and match)', async () => {
  for (const path of ['discover', 'match']) {
    const { ui, dialog } = await openWizard();
    try {
      assert.equal(await dialog.getByPlaceholder(BUSINESS).count(), 1, 'the name is on Start');
      assert.equal(await dialog.locator('[data-launch-profile]').count(), 1, 'the saved profile is on Start');
      assert.equal(await primary(dialog).isDisabled(), true, 'Next waits for the name');
      await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
      assert.equal(await primary(dialog).isDisabled(), false);
      await walk(dialog, { path, kind: 'find', tick: false, each: async (id) => {
        if (id === 'start') return;
        assert.equal(await dialog.getByPlaceholder(BUSINESS).count(), 0, `no name field on ${id}`);
        assert.equal(await dialog.locator('[data-launch-profile]').count(), 0, `no profile on ${id}`);
        assert.equal(await dialog.getByRole('textbox', { name: /business name/i }).count(), 0, `no business textbox on ${id}`);
      } });
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`T-606-03: ${size.width}x${size.height}: the dialog and the Next button stay put on all 8 steps of both data choices; the stepper and heading stay in view`, async () => {
    for (const kind of ['find', 'choose']) {
      const { ui, dialog } = await openWizard('discover', size);
      try {
        const boxes = [];
        await walk(dialog, { kind, each: async (id) => {
          const d = await dialog.boundingBox();
          const b = await primary(dialog).boundingBox();
          boxes.push({ id, top: d.y, height: d.height, width: d.width, btnTop: b.y, btnRight: b.x + b.width });
          const h = await heading(dialog).first().evaluate((el) => { let p = el.parentElement; while (p) { if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return true; p = p.parentElement; } return false; });
          assert.equal(h, false, `the heading is outside every scroll area on ${id}`);
          const list = await dialog.locator('ol[aria-label="Steps"]').evaluate((el) => { let p = el.parentElement; while (p) { if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return true; p = p.parentElement; } return false; });
          assert.equal(list, false, `the stepper is outside every scroll area on ${id}`);
          await dialog.locator(`[data-wiz-step="${id}"]`).first().evaluate((el) => { let p = el.parentElement; while (p && !/auto|scroll/.test(getComputedStyle(p).overflowY)) p = p.parentElement; if (p) p.scrollTop = p.scrollHeight; });
          const after = await heading(dialog).first().boundingBox();
          assert.ok(after.y >= d.y && after.y + after.height <= d.y + d.height, `the heading stays inside the dialog after scrolling on ${id}`);
        } });
        assert.equal(boxes.length, 8, `${kind}: eight steps (REQ-642 Filters, REQ-792 Path)`);
        const [first] = boxes;
        assert.ok(Math.abs(first.height - Math.min(820, size.height * 0.92)) <= 1.5, `${kind}: fixed height ${first.height}`);
        for (const b of boxes) for (const key of ['top', 'height', 'width', 'btnTop', 'btnRight']) assert.ok(Math.abs(b[key] - first[key]) <= 1, `${kind}: ${key} moved on ${b.id}: ${b[key]} vs ${first[key]}`);
        assert.deepEqual(errors(ui), []);
      } finally { await ui.close(); }
    }
  });
}

test('T-606-04: [data-wiz-heading] shows the decided text for each step and no step draws a second heading', async () => {
  for (const [path, ids] of [['discover', ['start', 'path', 'data', 'tree', 'links', 'filters', 'domains', 'review']], ['match', ['start', 'path', 'usecases', 'data', 'tree', 'links', 'filters', 'domains', 'review']]]) {
    const { ui, dialog } = await openWizard();
    try {
      const seen = [];
      await walk(dialog, { path, kind: 'find', each: async (id) => {
        seen.push(id);
        assert.equal((await heading(dialog).first().innerText()).trim(), HEADING[id]);
        if (['start', 'review', 'usecases'].includes(id)) {
          const others = await dialog.locator('h2, h3').evaluateAll((els) => els.filter((e) => e.id !== 'start-wizard-title' && !e.hasAttribute('data-wiz-heading')).map((e) => e.textContent));
          assert.deepEqual(others, [], `no second h2/h3 on ${id}`);
          assert.equal(await heading(dialog).count(), 1);
        }
      } });
      assert.deepEqual(seen, ids);
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

test('T-606-05: no side card and no comma list of picked names on any step, on both data choices', async () => {
  for (const kind of ['find', 'choose']) {
    const { ui, dialog } = await openWizard();
    try {
      await walk(dialog, { kind, each: async (id) => {
        assert.equal(await dialog.locator('[data-wiz-side]').count(), 0, `${kind}: no side card on ${id}`);
        if (kind === 'choose' && id === 'data') { await dialog.getByRole('checkbox', { name: 'sales', exact: true }).check({ timeout: 15000 }); }
        const text = await dialog.innerText();
        assert.doesNotMatch(text, /\bmain\s*,\s*sales\b|\bsales\s*,\s*main\b|main\.sales\.orders\s*,/, `${kind}: no comma list of names on ${id}`);
        assert.doesNotMatch(text, /Your discovery so far|holds \d+ tables/, `${kind}: no side card text on ${id}`);
      } });
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

test('T-606-06: Review & start shows the four cards with Edit, the runs list, a closed More settings, and the button text', async () => {
  for (const kind of ['find', 'choose']) {
    const { ui, dialog } = await openWizard();
    try {
      await walk(dialog, { kind });
      const review = dialog.locator('[data-wiz-step="review"]');
      await review.waitFor();
      for (const [card, value] of [['Business', /Example Co/], ['Data', kind === 'find' ? /Unity Catalog|catalog/i : /1 catalog/], ['Classify and links', /2 tables/], ['Domains', /2 domains/]]) {
        const box = review.locator('section, div, article').filter({ has: ui.page.getByText(card, { exact: true }) }).filter({ has: ui.page.getByRole('button', { name: `Edit ${card}` }) }).last();
        assert.match(await box.innerText(), value, `${kind}: ${card} card value`);
      }
      assert.equal(await review.locator('h4').filter({ hasText: /^Runs/ }).count(), 1, 'one Runs heading, not "Runs" above "Runs to start" (#12)');
      for (const card of ['Business', 'Data', 'Classify and links', 'Domains']) assert.ok((await review.getByRole('button', { name: `Edit ${card}` }).boundingBox()).height >= 24, `Edit ${card} is a 24 px target (#14)`);
      assert.equal(await review.locator('[data-run-row]').count(), 2, 'the runs list');
      const more = review.locator('details[data-wiz-advanced]');
      assert.equal(await more.evaluate((el) => el.open), false, `${kind}: More settings is closed`);
      assert.match(await more.locator('summary').innerText(), /^More settings \(optional\)$/);
      await more.locator('summary').click();
      await more.getByRole('button', { name: 'Goals', exact: true }).waitFor();
      await more.getByRole('button', { name: 'Settings', exact: true }).click();
      await more.locator('[data-wiz-more-settings]').click(); // LaunchPage's own inner toggle (lane ux_2 file) still sits above Data Management
      await more.getByRole('button', { name: 'Settings', exact: true }).waitFor({ timeout: 15000 });
      // REQ-642 (Amr approved the test sync 3 Dec 00:3xZ): Focus on part of your data moved out of More settings to the Filters step.
      assert.equal(await more.getByRole('button', { name: /Focus on part of your data/ }).count(), 0, `${kind}: Focus is on the Filters step, not in More settings`);
      assert.match((await primary(dialog).innerText()).trim(), /^Run all \d+ selected$/); // RC11K-K01-01, T-606-06
      await review.locator('[data-run-row] input[type=checkbox]').first().uncheck();
      assert.equal((await primary(dialog).innerText()).trim(), 'Run all 1 selected');
      await dialog.getByRole('button', { name: 'Edit Domains' }).click();
      await dialog.locator('[data-wiz-step="domains"]').first().waitFor();
      assert.equal((await heading(dialog).first().innerText()).trim(), HEADING.domains, 'Edit opens its step');
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
  const { ui, dialog } = await openWizard();
  try {
    await walk(dialog, { path: 'match' });
    assert.equal((await primary(dialog).innerText()).trim(), 'Start matching');
  } finally { await ui.close(); }
});

test('T-606-07: the footer left shows business, tables and domains after Start and the runs count on review; the launch body is the same plan', async () => {
  for (const kind of ['find', 'choose']) {
    const { ui, dialog, m } = await openWizard();
    try {
      let onData = '';
      await walk(dialog, { kind, each: async (id) => {
        if (id === 'start') assert.equal(await dialog.locator('[data-wiz-footer-left]').count(), 0, 'nothing on Start yet');
        if (id === 'domains') { // the domains arrive after the step shows
          await until(async () => /domains?$/.test(await dialog.locator('[data-wiz-footer-left]').innerText()), 'the footer counts the domains', 15000);
          onData = await dialog.locator('[data-wiz-footer-left]').innerText();
        }
      } });
      assert.match(onData, /^Example Co · 2 tables · 2 domains$/, `${kind}: footer on Domains [${onData}]`);
      assert.match(await dialog.locator('[data-wiz-footer-left] [data-runs-footer]').innerText(), /^2 Runs now, 0 Waits$/, `${kind}: footer on review`);
      await dialog.getByRole('button', { name: /^Run all \d+ selected$/ }).click();
      await until(() => m.launches.length === 1, 'one run-plan launch', 20000);
      const body = m.launches[0];
      assert.equal(body.params['00_business_name'], 'Example Co');
      assert.equal(body.params['15_operation'], 'Discover Use Cases');
      assert.equal(body.params['03_discovery_type'], 'Standard Discovery', `${kind}: AI Enhanced Discovery is opt-in only (REQ-600, RC11-B1-05)`);
      assert.deepEqual(body.runs.map((r) => r.plan.domain), ['Billing', 'Orders'], 'REQ-648: runs ranked by business fit (signal), Billing first');
      assert.deepEqual(body.runs.map((r) => r.plan.core_tables), [TABLES.slice(1), TABLES.slice(0, 1)]);
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

// RC11-B1-01: the footer counts belong to the data choice. Switching to Let me choose after the find path read the tables drops the find counts.
test('T-606-07: switching the data choice clears the tables and domains the footer counted for the other choice (RC11-B1-01)', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await walk(dialog, { kind: 'find', until: 'tree' });
    await until(async () => /2 tables/.test(await dialog.locator('[data-wiz-footer-left]').innerText()), 'the footer counts the found tables', 15000);
    await dialog.getByRole('button', { name: 'Back' }).click();
    await dialog.locator('[data-wiz-kind="choose"]').click({ timeout: 8000 });
    await until(async () => !/tables?/.test(await dialog.locator('[data-wiz-footer-left]').innerText().catch(() => '')), 'the footer drops the find counts', 8000);
  } finally { await ui.close(); }
});

test('T-606-07 match: the Match launch carries the use cases and the Match operation from Review & start', async () => {
  const { ui, dialog, m } = await openWizard();
  try {
    await walk(dialog, { path: 'match', kind: 'find' });
    await until(async () => !(await primary(dialog).isDisabled()), 'Start matching is on', 20000);
    await primary(dialog).click();
    await until(() => m.launches.length === 1, 'one run-plan launch', 20000);
    assert.deepEqual(m.launches[0].runs[0].plan.user_use_cases.map((u) => [u.ref, u.text]), [['1', 'Forecast weekly demand'], ['2', 'Reduce customer churn']]);
    assert.equal(m.launches[0].params['15_operation'], 'Match Use Cases');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-641 (Amr: "you allowing me to move next while domains still running!"): Next is off from the first paint of Classify, Links and Domains until the step
// is done. A MutationObserver reads Next the moment each heading shows (before the step's own code has reported), and the held domains route proves Next stays off.
test('T-641-01: Next is disabled from the first paint of Classify, Links and Domains, and while domains are still running', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  // Amr chose (3 Dec, AskUserQuestion "Hold the links read"): the links read is held until Links shows, so Links opens while it is still reading.
  let releaseLinks;
  const linksGate = new Promise((resolve) => { releaseLinks = resolve; });
  const { ui, dialog } = await openWizard('discover', null, async (_req, res) => { await gate; res.json(DOMAINS); }, async (_req, res) => { await linksGate; res.json({ suggestions: [] }); });
  try {
    const watch = (titles) => {
      window.__firstNext = {};
      const read = () => {
        const h = document.querySelector('[data-wiz-heading]')?.textContent.trim();
        const next = [...document.querySelectorAll('button')].find((b) => /^Next$/.test(b.textContent.trim()));
        if (h && titles.includes(h) && next && !(h in window.__firstNext)) window.__firstNext[h] = next.disabled;
      };
      new MutationObserver(read).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    };
    await walk(dialog, { until: 'links', each: async (id) => { if (id === 'data') await dialog.page().evaluate(watch, [HEADING.tree, HEADING.links, HEADING.domains]); } });
    await dialog.page().waitForTimeout(800);
    assert.equal(await primary(dialog).isDisabled(), true, 'Next stays off while the links read is still answering');
    releaseLinks();
    await until(async () => !(await primary(dialog).isDisabled()), 'Links is done', 20000);
    await primary(dialog).click();
    // REQ-642 (Amr approved the test sync 3 Dec 00:3xZ): Filters sits between Links and Domains.
    await until(async () => (await idOfHeading(dialog)) === 'filters', 'Filters shows', 15000);
    await until(async () => !(await primary(dialog).isDisabled()), 'Filters is done', 20000);
    await primary(dialog).click();
    await until(async () => (await idOfHeading(dialog)) === 'domains', 'Domains shows', 15000);
    await dialog.page().waitForTimeout(800);
    assert.equal(await primary(dialog).isDisabled(), true, 'Next stays off while the domains route is still answering');
    release();
    await until(async () => !(await primary(dialog).isDisabled()), 'Next is on when the domains are done', 20000);
    const first = await dialog.page().evaluate(() => window.__firstNext);
    assert.equal(first[HEADING.tree], true, 'Classify: Next off at first paint');
    assert.equal(first[HEADING.links], true, 'Links: Next off at first paint');
    assert.equal(first[HEADING.domains], true, 'Domains: Next off at first paint');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// RC11KF-K08-01 / K08-05: the join editor is on Links only; Review lists the use-case label and the row filters (None when unset).
test('RC11KF-K08-01: the Filters step does not repeat the Relationships block, and its column search is in view at 1440x900 and 1280x800', async () => {
  for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
    const { ui, dialog } = await openWizard('discover', size);
    try {
      await walk(dialog, { until: 'filters' });
      const step = dialog.locator('[data-wiz-step="filters"]');
      await step.getByRole('button', { name: /Focus on part of your data/ }).click();
      await step.getByRole('radio', { name: /Set filters by hand/ }).click();
      const box = dialog.getByRole('searchbox', { name: 'Search column names' });
      await box.waitFor({ timeout: 15000 });
      assert.equal(await step.locator('[data-section="relationships"]').count(), 0, 'no Relationships block on Filters (Links shows it)');
      assert.equal(await step.getByText('Relationships', { exact: true }).count(), 0, 'no Relationships heading on Filters');
      const b = await box.boundingBox();
      assert.ok(b.y + b.height <= size.height, `${size.width}: the search box is in view (bottom ${b.y + b.height})`);
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

test('RC11KF-K08-05: Review lists the use-case label and the row filters with Edit back to Filters, None when unset', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await walk(dialog);
    const review = dialog.locator('[data-wiz-step="review"]');
    await review.waitFor();
    for (const card of ['Use-case label', 'Row filters']) {
      const box = review.locator('section, div, article').filter({ has: ui.page.getByText(card, { exact: true }) }).filter({ has: ui.page.getByRole('button', { name: `Edit ${card}` }) }).last();
      assert.match(await box.innerText(), /None/, `${card} says None when not set`);
    }
    await review.getByRole('button', { name: 'Edit Row filters' }).click();
    await until(async () => (await idOfHeading(dialog)) === 'filters', 'Edit Row filters goes back to Filters', 15000);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('RC11KF-K08-03: one domain shows no minimum claim while Next is on (copy and Next agree)', async () => {
  const { ui, dialog } = await openWizard('discover', null, (_req, res) => res.json({ domains: [DOMAINS.domains[0]] }));
  try {
    await walk(dialog, { until: 'domains' });
    const step = dialog.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain]').first().waitFor({ timeout: 15000 });
    await until(async () => !(await primary(dialog).isDisabled()), 'Next is on with one domain', 20000);
    assert.equal(await step.getByText(/At least \d+ domains|Between \d+ and \d+/).count(), 0, 'no minimum is claimed');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('RC11KF-K02-01: Review shows Classify and links as counts, cards of one height, and Runs to start in view at 1440x900 and 1280x800', async () => {
  for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
    const { ui, dialog } = await openWizard('discover', size);
    try {
      await walk(dialog);
      const review = dialog.locator('[data-wiz-step="review"]');
      await review.waitFor();
      const card = review.locator('div').filter({ has: ui.page.getByRole('button', { name: 'Edit Classify and links' }) }).last();
      assert.match(await card.innerText(), /2 tables, 0 links/, 'counts in business words');
      const hs = await review.getByRole('button', { name: /^Edit / }).evaluateAll((bs) => bs.map((b) => b.parentElement.getBoundingClientRect()).map((r) => [Math.round(r.top), Math.round(r.height)]));
      for (const [top, h] of hs) assert.equal(h, hs.find(([t]) => t === top)[1], 'cards in one row have one height');
      const runs = await review.locator('h4', { hasText: 'Runs to start' }).boundingBox();
      const last = await review.locator('[data-run-row]').last().boundingBox();
      assert.ok(runs.y + runs.height <= size.height && last.y + last.height <= size.height, `${size.width}: Runs to start is in view (bottom ${last.y + last.height})`);
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});
