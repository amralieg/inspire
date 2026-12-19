// REQ-649 (REOPENS REQ-600): "let me choose" and "let Inspire find" differ only in which tables they pick. Every later step (Links, Domains)
// is the same component with the same props (Classify, Links, Domains, Review), so the same tables draw the same DOM on both paths. Must-keep: the step is not empty.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const TABLES = Array.from({ length: 28 }, (_, i) => `main.sales.t${String(i + 1).padStart(2, '0')}`);
const COLUMNS = Object.fromEntries(TABLES.slice(0, 2).map((t) => [t, ['id', 'ref_id']]));
const tbl = (from, n) => TABLES.slice(from - 1, from - 1 + n);
const GROUPS = [['Customer', tbl(1, 12), ['Customer Profile', 'Customer Service']], ['Order', tbl(13, 10), ['Order Capture', 'Order Fulfilment']],
  ['Asset', tbl(23, 6), ['Asset Register', 'Asset Repair']]];
const side = (table) => ({ table, column: 'id' });
const leaf = (name) => ({ level: 'table', name, fqn: `main.sales.${name}`, in: true, reason: 'Business table', tables: 1 });
const TREE = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [leaf('orders'), leaf('copy')] }] }] };
const mount = (app) => {
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(TREE));
  app.post('/api/relationships', (req, res) => (req.body.table
    ? res.json({ tables: Object.fromEntries(Object.entries(COLUMNS).map(([t, columns]) => [t, { columns }])), suggestions: [], metric_views: [] })
    : res.json({ suggestions: [{ from: side(TABLES[0]), to: side(TABLES[1]), source: 'declared key' }], labels: {}, metric_views: [] })));
  app.post('/api/inspire/domains/propose', (req, res) => {
    const asked = req.body.tables.map((t) => t.name);
    const dom = ([name, all, subs]) => { const tables = all.filter((t) => asked.includes(t)); const half = Math.ceil(tables.length / 2);
      return { name, tables, subdomains: subs.map((s, i) => ({ name: s, tables: i ? tables.slice(half) : tables.slice(0, half) })) }; };
    res.json({ domains: GROUPS.map(dom).filter((d) => d.tables.length) });
  });
};
const FIND = { businessName: 'Example Co', dataChoice: 'find', tables: TABLES.map((name) => ({ name })) };
const LINK_TABLES = { tables: Object.keys(COLUMNS) };
const CHOOSE = { ...FIND, dataChoice: 'choose', chosen: ['main.sales'] };

async function drawn(step, draft, waitFor) {
  if (step === 'links') draft = { ...draft, ...LINK_TABLES };
  const ui = await openUi('wizStep', {}, `&step=${step}`, { mount, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });
  try {
    const root = ui.page.locator(`[data-wiz-step="${step}"]`);
    await root.locator(waitFor).first().waitFor({ timeout: 20000 });
    if (step !== 'review') await until(async () => (await ui.page.locator('output[aria-label="Step ready"]').innerText()) === 'yes', `${step} settled`, 30000);
    const html = await root.evaluate((el) => el.outerHTML.replace(/\s(id|for|aria-labelledby|aria-describedby)="[^"]*"/g, ''));
    return html.replace(/(>Data<\/span><span[^>]*>)[^<]*/, '$1'); // the Data row names the table choice itself, the one permitted difference
  } finally { await ui.close(); }
}

for (const [step, waitFor] of [['links', '[data-wiz-link]'], ['domains', '[data-domain]'], ['tree', '[data-tree-totals]'], ['review', '[data-wiz-advanced]']]) {
  test(`REQ-649: the ${step} step draws the same DOM after "let me choose" and "let Inspire find"`, async () => {
    const found = await drawn(step, FIND, waitFor);
    const chosen = await drawn(step, CHOOSE, waitFor);
    assert.ok(found.length > 300, 'must-keep: the step is drawn, not empty');
    assert.equal(chosen, found);
  });
}
