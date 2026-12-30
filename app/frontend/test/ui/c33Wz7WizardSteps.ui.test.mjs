// REQ-776 / REQ-782 / REQ-773 / REQ-UPG-01: the v4 step flow of the Calculate value dialog: Data, Kinds, each kind, Market and public data,
// Your adjustments, Over time and cost, Value story, Terms. Sliders show without a fold, the Formula bar's Edit lands on the step that made a box,
// the adjustments reach the preview, the story and the one save, and a record saved before the upgrade opens and saves with the same keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, fakeYearly, goTo, mountWizard, next, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const FACTORS = [
  { id: 'confidence', label: 'Consumer confidence', why: 'Shoppers spend more when they feel secure.', likely_pct: 4, min_pct: -10, max_pct: 15 },
  { id: 'satisfaction', label: 'Customer satisfaction', why: 'Happy customers come back.', likely_pct: 2, min_pct: -5, max_pct: 8 },
];
const FACTOR_PLAN = { ...PLAN, economic_factors: FACTORS };
const V5 = ['Your data', 'What it is worth', 'Market factors', 'Your own items', 'Check and save'];
const first = PLAN.drivers[0];
const ROWS = [
  { id: 'a1', name: 'New branch network', how: 'pct', dir: 'up', value: 10, to: 'total', why: 'Six branches open in Q2' },
  { id: 'a2', name: 'Lost contract', how: 'amt', dir: 'down', value: 5000, to: first.id, why: '' },
];
const savedWith = (adjustments) => ({ version: 3, answers: { shape: 2, currency: 'USD', attribution_pct: 100, drivers: { [first.id]: { on: true, inputs: {} } }, calculated: true, ...(adjustments ? { adjustments } : {}) },
  yearly: fakeYearly({ plan: PLAN, answers: { drivers: { [first.id]: { on: true, inputs: { reduction_pct: 60 } } } } }, { calculated: true }) });

// The preview reply: the fake server's math, plus the echo of the adjustment rows it was sent (registered before mountWizard: the first route wins).
const mountWith = ({ plan = FACTOR_PLAN, previews = [], puts = [], saved = null } = {}) => (app) => {
  app.post('/api/inspire/value/case-plan', (_req, res) => res.json({ plan }));
  app.post('/api/inspire/value/preview', (req, res) => {
    previews.push(req.body);
    const y = fakeYearly(req.body);
    const rows = req.body.answers.adjustments || [];
    res.json({ yearly: rows.length ? { ...y, before_adjustments: y.total.amount, adjustments: rows.map((r) => ({ ...r, amount: 1000 })) } : y });
  });
  mountWizard({ puts, saved })(app);
};
const stepNames = async (dialog) => (await dialog.getByRole('list', { name: 'Steps' }).locator('li').allInnerTexts()).map((s) => s.replace(/^[\d✓]+\s*/, '').trim());
const landOn = (dialog, marker) => dialog.locator(`[data-wizard-page="${marker}"]`).waitFor({ timeout: 15000 });
const bars = (dialog) => dialog.locator('[data-value-formula-bar]').count();
const editBox = (dialog, id) => dialog.locator(`[data-formula-box="${id}"] [data-formula-edit]`).click();
const focusedIn = (dialog, marker) => dialog.page().evaluate((m) => { const el = document.activeElement; return el?.tagName === 'INPUT' && Boolean(el.closest(`[data-wizard-page="${m}"]`)); }, marker);

test('WZ7-A: the Steps list names the 5 steps (4 without market data) and Next walks market, adjustments, story, terms; the market data and ramp sections open inside the story folds', async () => {
  const run = await openCard(mountWith());
  try {
    const dialog = await openWizard(run.page, run.card);
    await goTo(dialog, 'kinds');
    assert.deepEqual(await stepNames(dialog), V5);
    for (let i = 0; i < 5 && !(await dialog.locator('[data-wizard-page="factors"]').count()); i += 1) { await next(dialog); await dialog.locator('[data-wizard-page]').first().waitFor(); }
    for (const marker of ['factors', 'adjustments', 'story:draft']) {
      await landOn(dialog, marker);
      if (marker !== 'story:draft') await next(dialog);
    }
    await dialog.locator('[data-story-fold]').evaluateAll((all) => all.forEach((d) => { d.open = true; }));
    await landOn(dialog, 'macro:offer');
    await landOn(dialog, 'economics:ramp');
    await next(dialog);
    await landOn(dialog, 'terms');
  } finally { await run.ui.close(); }
  const plain = await openCard(mountWizard({}));
  try {
    const dialog = await openWizard(plain.page, plain.card);
    await goTo(dialog, 'kinds');
    assert.deepEqual(await stepNames(dialog), V5.filter((n) => n !== 'Market factors'));
  } finally { await plain.ui.close(); }
});

test('WZ7-B: market sliders show with no fold; the economics inputs sit in their story fold and are visible once it opens; the story has no Assumptions group', async () => {
  const run = await openCard(mountWith());
  try {
    const dialog = await openWizard(run.page, run.card);
    await goTo(dialog, 'factors');
    for (const f of FACTORS) {
      const slider = dialog.getByRole('slider', { name: `${f.label} slider` });
      assert.equal(await slider.isVisible(), true, f.label);
      assert.equal(await slider.evaluate((el) => el.closest('details')), null, f.label);
    }
    await goTo(dialog, 'economics:ramp');
    const inputs = dialog.locator('[data-wizard-page="economics:ramp"] input, [data-wizard-page="economics:cost"] input');
    assert.ok(await inputs.count() > 0);
    for (let i = 0; i < await inputs.count(); i += 1) {
      assert.equal(await inputs.nth(i).isVisible(), true);
      assert.equal(await inputs.nth(i).evaluate((el) => el.closest('details[data-story-fold]') !== null && el.closest('details[data-story-fold]').open), true);
    }
    assert.equal(await dialog.locator('[data-wizard-page="economics:cost"]').count(), 1);
    await goTo(dialog, 'story:draft');
    for (const sel of ['details[data-assumptions]', '[data-assumption="factors"]', '[data-assumption="macro"]', '[data-assumption="ramp-cost"]']) assert.equal(await dialog.locator(sel).count(), 0, sel);
    assert.equal(await dialog.locator('details[data-story-numbers]').count(), 1, 'every number behind the story stays');
  } finally { await run.ui.close(); }
});

test('WZ7-C: Edit on a formula box lands on the step that made it with an input focused, Back returns, the bar is on every page and not in the footer', async () => {
  const run = await openCard(mountWith());
  try {
    const dialog = await openWizard(run.page, run.card);
    await goTo(dialog, 'factors');
    await dialog.getByLabel('Include Consumer confidence').check(); // the market box shows once a factor is included
    await goTo(dialog, 'story:draft');
    assert.equal(await dialog.locator('[data-wizard-footer] [data-value-formula-bar]').count(), 0);
    for (const [box, marker] of [[first.id, `driver:${first.id}`], ['market', 'factors'], ['adjustments', 'adjustments']]) {
      await editBox(dialog, box);
      await landOn(dialog, marker);
      if (box !== 'adjustments') assert.equal(await focusedIn(dialog, marker), true, `${box}: an input is focused`); // no row yet: no input there
      if (box === 'market') assert.equal(await dialog.page().evaluate(() => document.activeElement.type), 'range', 'the first slider is focused');
      await dialog.getByRole('button', { name: 'Back', exact: true }).click();
      await landOn(dialog, 'story:draft');
    }
    // the bar shows once on every page
    for (const marker of ['data', 'kinds', `driver:${first.id}`, 'factors', 'adjustments', 'economics:ramp', 'story:draft', 'terms']) {
      if (marker === 'data') { await editBox(dialog, 'volume'); await landOn(dialog, 'scope:facts'); } else await goTo(dialog, marker === 'terms' ? 'terms' : marker);
      assert.equal(await bars(dialog), 1, marker);
    }
  } finally { await run.ui.close(); }
});

test('WZ7-D: a row added on Your adjustments reaches the preview, the story and the one save', async () => {
  const previews = [];
  const puts = [];
  const run = await openCard(mountWith({ previews, puts }));
  try {
    const dialog = await openWizard(run.page, run.card);
    await goTo(dialog, 'adjustments');
    await dialog.locator('[data-adj-add]').click();
    await dialog.locator('[data-adj-field="name"]').fill('New branch network');
    await dialog.locator('[data-adj-field="value"]').fill('10');
    const want = [{ id: 'adj_1', name: 'New branch network', how: 'pct', dir: 'up', value: 10, to: 'total', why: '' }];
    for (let i = 0; i < 100 && previews.at(-1)?.answers.adjustments?.[0]?.value !== 10; i += 1) await new Promise((r) => setTimeout(r, 100));
    assert.deepEqual(previews.at(-1).answers.adjustments, want);
    await goTo(dialog, 'story:draft');
    assert.match(await dialog.locator('[data-story-line="Change"]').innerText(), /You added New branch network/);
    await goTo(dialog, 'terms');
    await dialog.locator('[data-value-accept]').check();
    await dialog.getByRole('button', { name: 'Accept and save' }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });
    assert.equal(puts.length, 1);
    assert.deepEqual(puts[0].answers.adjustments, want);
  } finally { await run.ui.close(); }
});

test('WZ7-E: a record saved before the upgrade walks every page and saves with no adjustments key; a record with rows shows them and previews them', async () => {
  const puts = [];
  const old = await openCard(mountWith({ puts }));
  try {
    const dialog = await openWizard(old.page, old.card);
    await goTo(dialog, 'adjustments');
    assert.equal(await dialog.locator('[data-adjustment-row]').count(), 0);
    await goTo(dialog, 'terms');
    await dialog.locator('[data-value-accept]').check();
    await dialog.getByRole('button', { name: 'Accept and save' }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });
    assert.equal(puts.length, 1);
    assert.equal('adjustments' in puts[0].answers, false);
    assert.deepEqual(old.ui.pageErrors, []);
  } finally { await old.ui.close(); }
  const previews = [];
  const mine = await openCard(mountWith({ previews, saved: savedWith(ROWS) }));
  try {
    const dialog = await openWizard(mine.page, mine.card);
    await goTo(dialog, 'adjustments');
    assert.deepEqual(await dialog.locator('[data-adj-field="name"]').evaluateAll((n) => n.map((x) => x.value)), ROWS.map((r) => r.name));
    assert.deepEqual(previews.find((p) => p.answers.adjustments)?.answers.adjustments, ROWS);
    assert.deepEqual(mine.ui.pageErrors, []);
  } finally { await mine.ui.close(); }
});
