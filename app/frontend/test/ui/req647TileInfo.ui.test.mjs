// REQ-647: a domain tile shows its table count and, when it has subdomains, their count (short info). A domain without subdomains shows no subdomain line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const ROUTE = '/api/inspire/domains/propose';
const tbl = (from, n) => Array.from({ length: n }, (_, i) => `main.sales.t${String(from + i).padStart(2, '0')}`);
const A = tbl(1, 10);
const B = tbl(11, 9);
const PROPOSAL = { domains: [
  { name: 'Customer', tables: A, subdomains: [{ name: 'Customer Profile', tables: A.slice(0, 5) }, { name: 'Customer Service', tables: A.slice(5) }] },
  { name: 'Order', tables: B, subdomains: [] },
] };
const DRAFT = { businessName: 'Example Co', dataChoice: 'find', tables: [...A, ...B].map((name) => ({ name })) };

test('T-647-02: a tile shows its subdomain count (must-fail on a tile without it); a domain with no subdomains shows none (must-keep)', async () => {
  const ui = await openUi('wizStep', {}, '&step=domains', { mount: (app) => app.post(ROUTE, (_req, res) => res.json(PROPOSAL)), init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Customer"]').waitFor({ timeout: 15000 });
    assert.equal((await step.locator('[data-domain="Customer"] [data-domain-count]').innerText()).trim(), '10 tables');
    assert.equal((await step.locator('[data-domain="Customer"] [data-domain-subcount]').innerText()).trim(), '2 subdomains');
    assert.equal(await step.locator('[data-domain="Order"] [data-domain-subcount]').count(), 0, 'no subdomain line when there are none');
  } finally { await ui.close(); }
});
