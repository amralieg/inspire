// W65 (REQ-806 item 13): accessibility of the catalog access grid. axe-core is not a dependency, so this uses the in-page audit (a11yAudit.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { scan, problems } from './a11yAudit.mjs';

test.after(closeBrowser);

const mount = (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: true }, { name: 'appcat', readable: true, inspire_readable: false },
    { name: 'locked', readable: false, inspire_readable: false }], truncated: false }));
  app.post('/api/access-request', (req, res) => res.json({ results: req.body.objects.map((o) => ({ full_name: o.full_name, sent: true })) }));
};
const open = async () => {
  const ui = await openUi('wizStep', {}, '&step=find', { mount, init: (p) => p.addInitScript(() => { window.__WIZ_DRAFT__ = { catalogs: [] }; }) });
  const step = ui.page.locator('[data-wiz-step="find"]');
  await step.getByRole('table').waitFor({ timeout: 15000 });
  await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
  return { ui, step };
};

test('W65 access grid: no unnamed control, no low contrast, in every access state', async () => {
  const { ui, step } = await open();
  try {
    assert.deepEqual(problems(await scan(ui.page, '[data-wiz-step="find"]')), []);
    await step.getByRole('button', { name: 'Request Access' }).click();
    await step.getByRole('button', { name: 'Try again' }).waitFor({ timeout: 15000 });
    assert.deepEqual(problems(await scan(ui.page, '[data-wiz-step="find"]')), []);
  } finally { await ui.close(); }
});

test('W65 access grid: colour is never the only signal; each state row says its state in text', async () => {
  const { ui, step } = await open();
  try {
    const text = async (n) => (await step.locator(`tr[data-grid-row="${n}"]`).innerText()).replace(/\s+/g, ' ');
    assert.match(await text('alpha'), /Accessible/);
    assert.match(await text('appcat'), /go\/inspire cannot read this yet/);
    assert.match(await text('locked'), /No access/);
    const names = await step.getByRole('button', { name: /Let go\/inspire read|Request Access/ }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    assert.deepEqual(names, ['Let go/inspire read', 'Request Access']);
  } finally { await ui.close(); }
});

test('W65 access grid: Tab order follows the visual order (top to bottom)', async () => {
  const { ui, step } = await open();
  try {
    const ys = await step.evaluate((root) => [...root.querySelectorAll('button, input, a[href]')].filter((e) => e.getBoundingClientRect().width > 0 && e.tabIndex >= 0).map((e) => e.getBoundingClientRect().top));
    assert.ok(ys.length >= 3);
    assert.deepEqual(ys, [...ys].sort((a, b) => a - b));
    assert.equal(await step.evaluate((root) => [...root.querySelectorAll('[tabindex]')].filter((e) => Number(e.getAttribute('tabindex')) > 0).length), 0);
  } finally { await ui.close(); }
});

// Run plan step: select buttons, tick boxes, mode labels.
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';
import { unnamedControls, weakFocus } from '../../../agent/agent/app_shell/web/test/access.mjs';

const openPlan = async () => {
  const ui = await openUi('wizStep', {}, '&step=runsPlan', { init: (p) => p.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { path: 'discover', domains: DOMAINS, hubs: HUBS }) });
  const step = ui.page.locator('[data-wiz-step="runsPlan"]');
  await step.locator('[data-run-row]').first().waitFor({ timeout: 15000 });
  return { ui, step };
};

test('W65 run plan: no axe-style problems, every control named, mode never colour only', async () => {
  const { ui, step } = await openPlan();
  try {
    assert.deepEqual(problems(await scan(ui.page, '[data-wiz-step="runsPlan"]')), []);
    assert.deepEqual(await unnamedControls(ui.page), []);
    for (const m of await step.locator('[data-run-mode]').allInnerTexts()) assert.match(m.trim(), /^(Runs now|Waits)$/);
  } finally { await ui.close(); }
});

test('W65 run plan: Tab order follows the visual order and every control shows a focus ring', async () => {
  const { ui, step } = await openPlan();
  try {
    // Per row the Tab order is handle, tick, move up, move down (left to right); rows follow each other top to bottom.
    const order = await step.locator('[data-run-row]').evaluateAll((rows) => rows.map((row) => {
      const stops = [...row.querySelectorAll('[data-run-handle], input[type=checkbox], button[aria-label^="Move run"]:not([disabled])')].map((e) => e.getBoundingClientRect());
      return { top: row.getBoundingClientRect().top, leftToRight: stops.every((r, i) => i === 0 || r.left > stops[i - 1].left), stops: stops.length };
    }));
    assert.ok(order.length >= 2 && order.every((r) => r.leftToRight && r.stops >= 3), JSON.stringify(order));
    assert.deepEqual(order.map((r) => r.top), order.map((r) => r.top).sort((x, y) => x - y));
    await ui.page.evaluate(() => document.querySelector('[data-wiz-step="runsPlan"] [data-run-row] input')?.focus());
    const walk = await weakFocus(ui.page, { max: 20 });
    assert.deepEqual(walk.weak, []);
  } finally { await ui.close(); }
});

test('W65 access grid: every control the keyboard reaches shows a focus ring', async () => {
  const { ui, step } = await open();
  try {
    await step.getByRole('button', { name: 'Request Access' }).click();
    await step.getByRole('button', { name: 'Check Access Now' }).waitFor({ timeout: 15000 });
    await ui.page.evaluate(() => document.querySelector('[data-wiz-step="find"] button, [data-wiz-step="find"] input')?.focus());
    const walk = await weakFocus(ui.page, { max: 12 });
    assert.deepEqual(walk.weak, []);
  } finally { await ui.close(); }
});

// Value map (lead chart): the domain colour is never the only signal, and a keyboard point shows a focus ring (static markup, no browser).
test('W65 value map: each point names its domain in text and none hides its focus outline', async () => {
  const { build } = await import('esbuild');
  const { createRequire } = await import('node:module');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const dir = mkdtempSync(path.join(os.tmpdir(), 'w65-'));
  const outfile = path.join(dir, 'b.cjs');
  await build({ stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueMap } from './src/components/results/ValueMap.jsx';",
    resolveDir: new URL('../../', import.meta.url).pathname, loader: 'jsx', sourcefile: 'entry.jsx' }, bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  const b = createRequire(import.meta.url)(outfile);
  rmSync(dir, { recursive: true, force: true });
  const useCases = [{ No: '1', Name: 'Alpha case', _domain: 'Orders', inspire_score: 7 }, { No: '2', Name: 'Beta case', _domain: 'Finance', inspire_score: 5 }];
  const out = b.renderToStaticMarkup(b.createElement(b.ValueMap, { useCases, valueTotals: { use_cases: {} } }));
  const circles = [...out.matchAll(/<circle[^>]*data-map-point[^>]*>/g)].map((m) => m[0]);
  assert.equal(circles.length, 2);
  assert.match(circles[0], /aria-label="[^"]*Orders/);
  assert.match(circles[1], /aria-label="[^"]*Finance/);
  for (const c of circles) assert.doesNotMatch(c, /outline:\s*none/);
});
