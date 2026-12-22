// REQ-647: the Domains step shows tiles, 5 per row, each with its table count and remove, merge and split icons; a big + tile adds a domain;
// "Remove all" empties the list; there is no "Domain actions" button. Runs the real step; the planted cases mutate the rendered page and must be caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const tbl = (from, n) => Array.from({ length: n }, (_, i) => `main.sales.t${String(from + i).padStart(2, '0')}`);
const NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf'];
const PROPOSAL = { domains: NAMES.map((name, i) => ({ name, tables: tbl(i * 4 + 1, 4), subdomains: [] })) };
const DRAFT = { businessName: 'Example Co', dataChoice: 'find', tables: PROPOSAL.domains.flatMap((d) => d.tables).map((name) => ({ name })) };
const open = () => openUi('wizStep', {}, '&step=domains', { mount: (app) => app.post('/api/inspire/domains/propose', (_req, res) => res.json(PROPOSAL)), init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT) });

// the row's criteria, read from the page; returns the list of broken criteria
const judge = (page) => page.evaluate((names) => {
  const step = document.querySelector('[data-wiz-step="domains"]');
  const problems = [];
  const tiles = [...step.querySelectorAll('[data-wiz-domains-grid] > li[data-domain]')];
  const tops = tiles.map((t) => Math.round(t.getBoundingClientRect().top));
  if (tops.filter((t) => t === tops[0]).length !== 5) problems.push(`row 1 holds ${tops.filter((t) => t === tops[0]).length} tiles, not 5`);
  for (const t of tiles) {
    const n = t.getAttribute('data-domain');
    if (!/^\d+ tables?$/.test(t.querySelector('[data-domain-count]')?.textContent.trim() || '')) problems.push(`${n}: no table count`);
    for (const verb of ['Remove', 'Merge', 'Split']) if (!t.querySelector(`button[aria-label="${verb} ${n}"]`)) problems.push(`${n}: no ${verb} icon`);
  }
  if (!step.querySelector('[data-domain-add] button[aria-label="Add domain"]')) problems.push('no + tile');
  if (![...step.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Remove all')) problems.push('no Remove all');
  if ([...document.querySelectorAll('button')].some((b) => /domain actions/i.test(b.textContent))) problems.push('a Domain actions button is shown');
  return problems;
}, NAMES);

async function ready(ui) { await ui.page.locator('[data-domain="Golf"]').waitFor({ timeout: 15000 }); await ui.page.locator('[data-domain-add]').waitFor({ timeout: 15000 }); }

test('REQ-647 must-keep: tiles 5 per row with count, remove, merge and split icons, a + tile, Remove all, no Domain actions button', async () => {
  const ui = await open();
  try {
    await ready(ui);
    assert.deepEqual(await judge(ui.page), []);
  } finally { await ui.close(); }
});

test('REQ-647 must-fail: a tile without its Merge icon, a sixth tile in the first row, a missing + tile and a Domain actions button are each caught', async () => {
  const plants = {
    'no Merge icon': (d) => d.querySelector('button[aria-label="Merge Alpha"]').remove(),
    'no + tile': (d) => d.querySelector('[data-domain-add]').remove(),
    'Domain actions': (d) => { const b = d.createElement('button'); b.textContent = 'Domain actions'; d.querySelector('[data-wiz-step="domains"]').append(b); },
    'six per row': (d) => { d.querySelector('[data-wiz-domains-grid]').style.gridTemplateColumns = 'repeat(6, 1fr)'; },
  };
  const expect = { 'no Merge icon': /Alpha: no Merge icon/, 'no + tile': /no \+ tile/, 'Domain actions': /Domain actions button/, 'six per row': /row 1 holds 6 tiles, not 5/ };
  for (const [name, plant] of Object.entries(plants)) {
    const ui = await open();
    try {
      await ready(ui);
      await ui.page.evaluate(`(${plant.toString()})(document)`);
      const problems = await judge(ui.page);
      process.stdout.write(`planted ${name}: ${problems.join('; ')}\n`);
      assert.ok(problems.some((p) => expect[name].test(p)), `${name} not caught: ${problems.join('; ')}`);
    } finally { await ui.close(); }
  }
});

test('REQ-647 must-keep: the tile Remove icon drops its domain and Remove all empties the list', async () => {
  const ui = await open();
  try {
    await ready(ui);
    await ui.page.locator('button[aria-label="Remove Alpha"]').click();
    await ui.page.waitForFunction(() => !document.querySelector('[data-domain="Alpha"]'), null, { timeout: 5000 });
    assert.equal(await ui.page.locator('[data-wiz-domains-grid] > li[data-domain]').count(), 6);
    await ui.page.getByRole('button', { name: 'Remove all' }).click();
    await ui.page.waitForFunction(() => !document.querySelector('[data-wiz-domains-grid] > li[data-domain]'), null, { timeout: 5000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
