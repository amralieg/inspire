// REQ-606 lane ux_4 (T-606-19..23): Links, Domains, Classify headings and actions; the Start page buttons. The shell shows each step heading, so a
// step renders none of its own; Domains shows the summary first and one actions menu per row; the empty Start page has one primary button.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));
const ready = (page) => page.locator('output[aria-label="Step ready"]').innerText();
const lines = async (loc) => (await loc.innerText()).split('\n').map((l) => l.trim()).filter(Boolean);

// Links
const side = (table, column) => ({ table: `main.s.${table}`, column });
const COLUMNS = { 'main.s.orders': ['order_id', 'customer_id'], 'main.s.customers': ['customer_id', 'name'] };
const linksMount = (app) => app.post('/api/relationships', (req, res) => (req.body.table
  ? res.json({ tables: Object.fromEntries(Object.entries(COLUMNS).map(([t, columns]) => [t, { columns }])), suggestions: [], metric_views: [] })
  : res.json({ suggestions: [{ from: side('orders', 'customer_id'), to: side('customers', 'customer_id'), source: 'declared key' }], labels: {}, metric_views: [] })));

test('T-606-19: the Links step has no own heading and one description line above the join list', async () => {
  const ui = await openUi('wizStep', {}, '&step=links', { mount: linksMount, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: Object.keys(COLUMNS) }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="links"]');
    await step.locator('[data-wiz-link]').first().waitFor({ timeout: 15000 });
    assert.equal(await step.locator('h2, h3, h4').count(), 0, 'no own heading');
    const text = await step.innerText();
    assert.equal(text.includes('How your tables join'), false, 'no second header');
    assert.equal(text.includes('go/inspire suggests joins by column name'), false, 'no second description');
    assert.match((await lines(step))[0], /^Best effort from declared keys/, 'the one description is the first text');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// Domains
const ROUTE = '/api/inspire/domains/propose';
const tbl = (from, n) => Array.from({ length: n }, (_, i) => `main.sales.t${String(from + i).padStart(2, '0')}`);
const GROUPS = [['Customer', tbl(1, 12), ['Customer Profile', 'Customer Service']], ['Order', tbl(13, 10), ['Order Capture', 'Order Fulfilment']],
  ['Asset', tbl(23, 6), ['Asset Register', 'Asset Repair']]];
const dom = (name, tables, subs) => ({ name, tables, subdomains: subs.map((s, i) => ({ name: s, tables: i ? tables.slice(Math.ceil(tables.length / 2)) : tables.slice(0, Math.ceil(tables.length / 2)) })) });
const answerFor = (asked, rename = {}) => ({ domains: GROUPS.map(([name, all, subs]) => [name, all.filter((t) => asked.includes(t)), subs])
  .filter(([, tables]) => tables.length).map(([name, tables, subs]) => dom(rename[name] || name, tables, subs)) });
const DRAFT = { businessName: 'Example Co', dataChoice: 'find', tables: tbl(1, 28).map((name) => ({ name })) };
const openDomains = (mount) => openUi('wizStep', {}, '&step=domains', { mount, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT) });
const settled = (page) => until(async () => (await ready(page)) === 'yes', 'the proposal is settled', 30000);

test('T-606-20: Domains lists the summary first, no own heading, and the merge line only when from > to, under the summary', async () => {
  // Chunks of 8 tables: the same names every time merge as a no-op (3 into 3).
  const same = await openDomains((app) => app.post(ROUTE, (req, res) => res.json(answerFor(req.body.tables.map((t) => t.name)))));
  try {
    const step = same.page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Customer"]').waitFor({ timeout: 15000 });
    await settled(same.page);
    assert.match(await step.locator('[data-domains-dedupe]').innerText(), /^\d+ found, merged to 3\.$/, 'REQ-640: every multi-chunk pass shows the line, also 3 into 3');
    assert.equal(await step.locator('h2, h3').count(), 0, 'no own heading');
    assert.match((await lines(step))[0], /^3 domains, 6 subdomains, 28 tables$/, 'the summary is the first text');
    assert.deepEqual(errors(same), []);
  } finally { await same.close(); }
  // A later chunk names Order as ORDER: 4 domains join into 3.
  let n = 0;
  const merged = await openDomains((app) => app.post(ROUTE, (req, res) => { n += 1; res.json(answerFor(req.body.tables.map((t) => t.name), n >= 3 ? { Order: 'ORDER' } : {})); }));
  try {
    const step = merged.page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domains-dedupe]').waitFor({ timeout: 30000 });
    await settled(merged.page);
    const all = await lines(step);
    assert.match(all[0], /^3 domains, 6 subdomains, 28 tables$/, 'the summary is first');
    assert.match(all[1], /^\d+ found, merged to 3\.$/, 'REQ-640: the merge line is right under the summary');
    assert.equal(await step.locator('h2, h3').count(), 0);
    assert.deepEqual(errors(merged), []);
  } finally { await merged.close(); }
});

test('T-606-21: each domain row has one actions menu (Rename, Move tables) and a small one a visible Merge button and a subdomain uses the same menu', async () => {
  const ui = await openDomains((app) => app.post(ROUTE, (req, res) => res.json(answerFor(req.body.tables.map((t) => t.name)))));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Asset"]').waitFor({ timeout: 15000 });
    await settled(page);
    const asset = step.locator('[data-domain="Asset"]');
    // REQ-647 supersedes the row menu and the small-domain Merge into button: every tile has Remove, Merge and Split icons, and no Domain actions button.
    for (const name of ['Remove Asset', 'Merge Asset', 'Split Asset']) assert.equal(await asset.getByRole('button', { name, exact: true }).count(), 1, `${name} is an icon button on the tile`);
    assert.equal(await step.getByRole('button', { name: /^Domain actions|^Subdomain actions/ }).count(), 0, 'REQ-647: no Domain actions button');
    assert.equal(await step.getByText(/Small: under|Merge it from the actions menu/).count(), 0, 'the old per-row hint is gone');
    assert.match(await step.locator('[data-domains-small-hint]').innerText(), /Asset/, 'one hint line names the small domains');
    assert.equal(await step.locator('[data-domains-small-hint]').count(), 1, 'one hint line for all small domains');
    assert.equal(await asset.locator('button.underline').count(), 0, 'no underlined link');
    assert.equal(await asset.locator('[data-subdomain="Asset Register"]').getByRole('button', { name: 'Rename subdomain' }).count(), 1);
    // RC11K5-K22-01: rename is a quiet icon (no repeated text label) and the card grid fills the step width.
    assert.equal(await asset.locator('[data-subdomain="Asset Register"]').getByText('Rename subdomain', { exact: true }).count(), 0, 'no visible Rename subdomain text');
    const gridW = await step.locator('[data-wiz-domains-grid]').evaluate((el) => { const k = [...el.children]; return [el.getBoundingClientRect().width, Math.max(...k.map((c) => c.getBoundingClientRect().right)) - el.getBoundingClientRect().left]; });
    assert.ok(gridW[1] >= gridW[0] * 0.6, `cards use the step width (${gridW})`);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-606-21b: Enter in the rename box saves the name like Save name; Escape cancels (RC11D-B3-01)', async () => {
  const ui = await openDomains((app) => app.post(ROUTE, (req, res) => res.json(answerFor(req.body.tables.map((t) => t.name)))));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Asset"]').waitFor({ timeout: 15000 });
    await settled(page);
    const asset = step.locator('[data-domain="Asset"]');
    await asset.getByRole('button', { name: 'Rename domain' }).click(); // REQ-647: was Domain actions > Rename domain
    await asset.getByLabel('Domain name').fill('Buying');
    await page.keyboard.press('Enter');
    await step.locator('[data-domain="Buying"]').waitFor({ timeout: 5000 });
    assert.equal(await step.getByRole('button', { name: 'Save name' }).count(), 0, 'the editor closed');
    const buying = step.locator('[data-domain="Buying"]');
    await buying.getByRole('button', { name: 'Rename domain' }).click();
    await buying.getByLabel('Domain name').fill('Nope');
    await page.keyboard.press('Escape');
    assert.equal(await step.getByRole('button', { name: 'Save name' }).count(), 0, 'Escape closed the editor');
    assert.equal(await step.locator('[data-domain="Nope"]').count(), 0, 'and kept the old name');
  } finally { await ui.close(); }
});

// Classify
const leaf = (name, inn) => ({ level: 'table', name, fqn: `main.sales.${name}`, in: inn, reason: 'Business table', tables: 1 });
const TREE = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [leaf('orders', true), leaf('copy', false)] }] }] };

test('T-606-22: Classify has no own h2 and its description is the first text', async () => {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', (_req, res) => res.json(TREE)) });
  try {
    const step = ui.page.locator('[data-wiz-step="tree"]');
    await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    assert.equal(await step.locator('h2').count(), 0, 'no own h2');
    assert.equal((await step.innerText()).includes('What should go/inspire leave out?'), false);
    assert.match((await lines(step))[0], /^go\/inspire sorted your catalogs/, 'the description is first');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// Start page
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const startMount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [], all: null, truncated: false, cap: 20 }));

test('T-606-23: the empty Start page has one primary Start New Discovery; "look at the demo" shows only with a demo on screen', async () => {
  for (const demo of [true, false]) {
    const ui = await openUi('choose', EMPTY, demo ? '&demo=1' : '', { mount: startMount });
    try {
      const { page } = ui;
      await page.getByText('No runs of your own yet').waitFor({ timeout: 20000 });
      const buttons = page.locator('[data-start-new]');
      const variants = await buttons.evaluateAll((els) => els.map((el) => el.getAttribute('data-variant')));
      assert.equal(variants.filter((v) => v === 'primary').length, 1, `one primary button (demo=${demo}): ${variants}`);
      assert.equal(await page.locator('[data-run="demo"]').count(), demo ? 1 : 0);
      assert.equal((await page.locator('body').innerText()).includes('look at the demo'), demo, `the demo words follow the demo row (demo=${demo})`);
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

test('RC11K5-K00-02: 3000 name-match links render as a capped list with the count, and Add a link stays responsive', async () => {
  const side = (table, column) => ({ table: `main.s.${table}`, column });
  const many = Array.from({ length: 3000 }, (_, i) => ({ from: side(`t${i}`, 'owner_no'), to: side('orders', 'owner_no'), source: 'matching column name' }));
  const mount = (a) => a.post('/api/relationships', (req, res) => res.json(req.body.table ? { tables: {}, suggestions: [], metric_views: [] } : { suggestions: many, labels: {}, metric_views: [] }));
  const ui = await openUi('wizStep', {}, '&step=links', { mount, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: ['main.s.orders', ...many.map((l) => l.from.table)] }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="links"]');
    await until(async () => (await step.locator('[data-wiz-link]').count()) > 0, 'links show', 15000);
    assert.ok((await step.locator('[data-wiz-link]').count()) <= 200, 'at most 200 rows are drawn');
    assert.match(await step.locator('[data-wiz-links-summary]').innerText(), /3000 links/);
    assert.match(await step.locator('[data-wiz-links-capped]').innerText(), /200 of 3000/);
    await step.locator('[data-wiz-join-add]').click();
    await step.locator('[data-relationships]').waitFor({ timeout: 4000 });
    assert.ok((await step.locator('[data-relationship]').count()) <= 200, 'the add panel draws at most 200 rows');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('RC11KF-K02-01: the Review "Classify and links" card is one line of counts, with no table.column path', async () => {
  const joins = Array.from({ length: 31 }, (_, i) => ({ from: { table: `main.s.t${i}`, column: 'owner_no' }, to: { table: 'main.s.orders', column: 'owner_no' }, removed: i < 2 }));
  const ui = await openUi('wizStep', {}, '&step=review', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: ['main.s.orders'], joins }) });
  try {
    const card = ui.page.locator('[data-wiz-step="review"]').locator('div').filter({ has: ui.page.getByRole('button', { name: 'Edit Classify and links' }) }).last();
    await card.waitFor({ timeout: 15000 });
    const text = await card.innerText();
    assert.doesNotMatch(text, /->|→|\w\.\w/, `no column path: ${text}`);
    assert.match(text, /29 links \(2 removed\)/);
    const value = card.locator('span').nth(1);
    assert.ok((await value.boundingBox()).height < 24, 'the value is one line');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});
