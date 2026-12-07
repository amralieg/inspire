// REQ-803 F3: the Data step asks /api/run/check once for a burst of ticks (debounced), aborts the ask a newer one or leaving the step
// supersedes, and a slow answer that arrives after the person left the step raises no console error.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const SCHEMAS = { alpha: ['sales', 'hr', 'ops'], beta: ['x'] };
const mount = (check) => (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: Object.keys(SCHEMAS).map((name) => ({ name, readable: true, inspire_readable: true })), truncated: false }));
  app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: SCHEMAS[req.params.catalog].map((name) => ({ name, full_name: `${req.params.catalog}.${name}`, readable: true, inspire_readable: true })) }));
  app.post('/api/run/check', check);
};
const open = (check) => openUi('wizStep', {}, '&step=data', { mount: mount(check), init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { dataChoice: 'choose' }; }) });
const tick = async (step, names) => {
  await step.getByRole('button', { name: /Expand alpha/i }).click();
  for (const n of names) await step.getByRole('checkbox', { name: `alpha.${n}`, exact: true }).check({ timeout: 15000 });
};

test('REQ-803 F3: ticking three boxes quickly sends one run check for the whole pick, never overlapping ones', async () => {
  const seen = []; let open_ = 0; let overlap = 0;
  const ui = await open((req, res) => {
    let text = ''; req.on('data', (c) => { text += c; }); req.on('end', () => seen.push(text)); open_ += 1; overlap = Math.max(overlap, open_);
    let done = false; const end = () => { if (!done) { done = true; open_ -= 1; } };
    req.on('close', end); setTimeout(() => { res.json({ permissions: [], warnings: [] }); end(); }, 800);
  });
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    await tick(step, ['sales', 'hr', 'ops']);
    await ui.page.waitForTimeout(3000);
    assert.equal(seen.length, 1, `${seen.length} run checks for 3 quick ticks`);
    assert.equal(overlap, 1);
    assert.match(seen[0], /alpha\.sales.*alpha\.hr.*alpha\.ops/, 'the one check carries the whole pick');
  } finally { await ui.close(); }
});

test('REQ-803 F3: a run check answered 504 after the person left the step raises no console error', async () => {
  let arrived = 0;
  const ui = await open((_req, res) => { arrived += 1; setTimeout(() => res.status(504).json({ error: 'The check took too long' }), 1500); });
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    await tick(step, ['sales']);
    const deadline = Date.now() + 10000;
    while (!arrived && Date.now() < deadline) await ui.page.waitForTimeout(100);
    assert.equal(arrived, 1, 'the check was asked');
    await ui.page.getByRole('button', { name: 'Back', exact: true }).click();
    await ui.page.waitForTimeout(3000);
    assert.deepEqual(ui.pageErrors, [], 'no console error from the late answer');
  } finally { await ui.close(); }
});
