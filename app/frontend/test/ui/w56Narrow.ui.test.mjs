// W56 (REQ-806): every Start wizard step and every run page fits a 390 px phone: no sideways scroll, no clipped control, tap targets of at least 24 px.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const NARROW = { width: 390, height: 844 };
const MIN_TAP = 24;

// Runs in the page: what overflows the 390 px viewport, and which visible controls are cut off or too small to tap.
function measure(min) {
  const vw = document.documentElement.clientWidth;
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('.sr-only,[hidden],[aria-hidden="true"]');
  };
  const scrolls = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) return true; return false; };
  const label = (el) => { const r = el.getBoundingClientRect(); return `${el.tagName.toLowerCase()}[${(el.getAttribute('aria-label') || el.textContent || el.getAttribute('name') || '').trim().slice(0, 40)}] ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const controls = [...document.querySelectorAll('button, [role="button"], [role="tab"], select, input:not([type="hidden"]), textarea, a[href]')].filter(shown);
  const clipped = controls.filter((el) => { const r = el.getBoundingClientRect(); return (r.right > vw + 1 || r.left < -1) && !scrolls(el); }).map(label);
  const small = controls.filter((el) => {
    const r = el.getBoundingClientRect();
    if (el.matches('input[type="checkbox"],input[type="radio"]') && el.closest('label')) { const l = el.closest('label').getBoundingClientRect(); return l.width < min || l.height < min; }
    if (el.closest('svg')) return false; // a chart mark (the Value map dot): the same use case has a full-size row in the list
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') return false; // inline links in a sentence are exempt (WCAG 2.5.8)
    return r.width < min || r.height < min;
  }).map(label);
  return { scrollWidth: document.documentElement.scrollWidth, vw, clipped, small };
}

async function assertFits(page, what) {
  await page.waitForTimeout(400);
  const got = await page.evaluate(measure, MIN_TAP);
  assert.ok(got.scrollWidth <= got.vw, `${what}: horizontal scroll, page is ${got.scrollWidth}px in a ${got.vw}px viewport`);
  assert.deepEqual(got.clipped, [], `${what}: controls cut off at the screen edge`);
  assert.deepEqual(got.small, [], `${what}: tap targets under ${MIN_TAP}px`);
}

const WIZ_STEPS = ['links', 'find', 'data', 'kind', 'plan', 'usecases', 'matchReview', 'runsPlan', 'review', 'domains', 'tree'];
const TABLES = ['main.s.a1', 'main.s.a2'];
const DRAFT = { path: 'discover', domains: [{ name: 'Sales', tables: TABLES }], hubs: [], tables: TABLES };
// The Domains step reads table objects; the others read names.
const draftFor = (step) => (step === 'domains' ? { businessName: 'Example Co', dataChoice: 'find', tables: TABLES.map((name) => ({ name })) } : DRAFT);
const proposeDomains = (app) => app.post('/api/inspire/domains/propose', (req, res) => res.json({ domains: [{ name: 'Sales', tables: req.body.tables.map((t) => t.name), subdomains: [] }] }));

for (const step of WIZ_STEPS) {
  test(`W56 REQ-806: Start wizard step ${step} fits 390 px`, async () => {
    const ui = await openUi('wizStep', {}, `&step=${step}`, { mount: proposeDomains, init: async (page) => {
      await page.setViewportSize(NARROW);
      await page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draftFor(step));
    } });
    try {
      await ui.page.locator(`[data-wiz-step="${step}"]`).waitFor({ timeout: 15000 });
      await assertFits(ui.page, `wizard ${step}`);
    } finally { await ui.close(); }
  });
}

const open = (what, state = {}, query = '') => openUi(what, state, query, { init: (page) => page.setViewportSize(NARROW) });

test('W56 REQ-806: Monitor fits 390 px', async () => {
  const ui = await open('monitor');
  try { await ui.page.waitForTimeout(500); await assertFits(ui.page, 'Monitor'); } finally { await ui.close(); }
});

test('W56 REQ-806: Runs list fits 390 px', async () => {
  const ui = await openUi('runs', {}, '', { init: (page) => page.setViewportSize(NARROW), mount: (app) => app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [
    { plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' }, { plan_id: 'p-8', session_id: '5002', domain: 'Beta', status: 'queued' }] })) });
  try { await ui.page.locator('[data-run-row="p-9"]').waitFor({ timeout: 15000 }); await assertFits(ui.page, 'Runs'); } finally { await ui.close(); }
});

test('W56 REQ-806: Review (use cases, Value story, Docs) fits 390 px', async () => {
  const ui = await open('results', REVIEW_STATE);
  const { page } = ui;
  try {
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    await assertFits(page, 'Review use cases');
    await toView(page, 'Overview');
    await page.locator('[data-overview-panel="story"]').waitFor();
    await assertFits(page, 'Review Value (Story)');
    await page.locator('[data-overview-panel="documents"]').click();
    await assertFits(page, 'Review Docs (Documents)');
  } finally { await ui.close(); }
});

test('W56 REQ-806: Build fits 390 px', async () => {
  const ui = await open('implement');
  try { await ui.page.waitForTimeout(800); await assertFits(ui.page, 'Build'); } finally { await ui.close(); }
});
