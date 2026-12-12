// FX-96 (REQ-492, REQ-495): the value dialog draws each formula as boxes joined by signs into a result box, charts the parts of the yearly total,
// and asks how confident the user is in the value (REQ-507: a Low/Medium/High question on the Ramp and cost step).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, mountWizard, openCard, openWizard, goTo } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const text = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();
const est = (id, label, kind, def) => ({ id, label, kind, source: 'estimate', default: def, why: '', help: 'Help.' });
const dat = (id, label, kind) => ({ id, label, kind, source: 'data', metric: 'records', help: 'Help.' });
const PLAN4 = { ...PLAN, groups: [{ g: 'All', records_per_year: 8352, metrics: {} }], grouping: 'region',
  drivers: [{ id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', on: true, why: 'Fewer hours.', asks: [
    dat('events_per_year', 'Times the task is done per year', 'count'), est('people', 'People who work on it each time', 'count', 1),
    est('hours_saved', 'Hours saved each time', 'hours', 1.8), est('cost_per_hour', 'Cost of one hour of work', 'money', 104)] }] };
const mount = (app, plan = PLAN4) => {
  app.post('/api/inspire/value/preview', (req, res) => {
    const i = req.body.answers.drivers.time_saved.inputs;
    const amount = 8352 * i.people * i.hours_saved * i.cost_per_hour;
    res.json({ yearly: { verb: 'REDUCE COST', period: 'Per Year', currency: 'USD', total: { unit: 'USD', amount }, estimated: true, calculated: false,
      parts: [{ id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', amount, inputs: [{ id: 'events_per_year', value: 8352 }, ...Object.entries(i).map(([id, value]) => ({ id, value }))] }], case_noun: 'record', attribution_pct: 100 } });
  });
  mountWizard({ planReply: { plan } })(app);
};
const ready = (page) => page.waitForFunction(() => /\$\d/.test(document.querySelector('[data-kind-amount]')?.textContent || ''), null, { timeout: 15000 });

test('V1 (REQ-492): one box per input, signs between them, and a result box equal to the shown amount; moving an input moves the result', async () => {
  const { ui, card, page } = await openCard(mount);
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:time_saved');
    const diagram = dialog.locator('[data-formula-diagram]');
    await diagram.waitFor({ timeout: 15000 });
    await ready(page);
    assert.equal(await diagram.locator('[data-diagram-input]').count(), 4);
    assert.equal(await diagram.locator('[data-diagram-op]').count(), 4, 'three signs between four boxes, one equals sign');
    const result = await text(diagram.locator('[data-diagram-result]'));
    // D-C52-18 (Q14 a, INS-AMR-16)
    assert.ok((await text(dialog.locator('[data-formula-line]'))).includes(result), `result ${result} is the shown amount`);
    await dialog.locator('[data-ask="cost_per_hour"] input[type=number]').fill('50');
    await page.waitForFunction((b) => document.querySelector('[data-diagram-result]')?.textContent !== b, result, { timeout: 15000 });
    await ready(page);
    assert.match(await text(diagram.locator('[data-diagram-input]').nth(3)), /\$50/);
    assert.ok((await text(dialog.locator('[data-formula-line]'))).includes(await text(diagram.locator('[data-diagram-result]'))));
  } finally { await ui.close(); }
});

test('V2 (REQ-495): the chart has one bar per part of the yearly total, and the confidence is a Low/Medium/High question with no meter', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:time_saved');
    const chart = dialog.locator('[data-value-charts]');
    await chart.waitFor({ timeout: 15000 });
    await chart.locator('[data-chart-bar]').first().waitFor({ timeout: 15000 });
    assert.equal(await chart.locator('[data-chart-bar]').count(), 3, 'three kinds are on');
    assert.equal(await dialog.locator('[data-confidence-meter]').count(), 0, 'the confidence is no longer a meter');
    await goTo(dialog, 'economics:cost');
    const confidence = dialog.getByRole('radiogroup', { name: 'How confident are you in this value?' });
    assert.match(await text(confidence), /How confident are you in this value\?.*Low.*Medium.*High/);
    assert.equal(await confidence.getByRole('radio').count(), 3);
    await confidence.getByRole('radio', { name: 'High' }).check();
    assert.equal(await confidence.getByRole('radio', { name: 'High' }).isChecked(), true);
    assert.equal(await dialog.locator('[role="meter"]').count(), 0);
  } finally { await ui.close(); }
});

// c19 REQ-495 ("the value calcuations needs graphs, digrams, and it need to show the custome confidence"): the answer is shown as a picture
// with the value it qualifies, not only asked. Fails on 7a60eef90: the review step prints "Confidence: high" as plain text.
test('V2b (REQ-495): the chosen confidence is drawn as a Low/Medium/High visual beside the value on the review step', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'economics:cost');
    await dialog.getByRole('radiogroup', { name: 'How confident are you in this value?' }).getByRole('radio', { name: 'High' }).check();
    await goTo(dialog, 'terms');
    const visual = dialog.locator('[data-confidence-visual]');
    await visual.waitFor({ timeout: 15000 });
    assert.equal(await visual.getAttribute('data-confidence-level'), 'high');
    assert.match(await text(visual), /High confidence/i);
    assert.equal(await visual.locator('[data-confidence-step]').count(), 3, 'Low, Medium and High steps');
    assert.equal(await visual.locator('[data-confidence-step][data-on]').count(), 3, 'High lights all three steps');
  } finally { await ui.close(); }
});

for (const [w, h] of [[1280, 800], [1440, 900]]) {
  test(`V3: nothing overflows the dialog at ${w} px`, async () => {
    const { ui, card, page } = await openCard(mount);
    try {
      await page.setViewportSize({ width: w, height: h });
      const dialog = await openWizard(page, card);
      await goTo(dialog, 'driver:time_saved');
      await dialog.locator('[data-formula-diagram]').waitFor({ timeout: 15000 });
      await dialog.locator('[data-value-charts]').waitFor({ timeout: 15000 });
      await ready(page);
      const bad = await dialog.evaluate((root) => {
        const box = root.getBoundingClientRect();
        const out = [];
        for (const el of root.querySelectorAll('[data-formula-diagram], [data-diagram-input], [data-diagram-result], [data-value-charts], [data-chart-bar], [data-confidence-meter]')) {
          const r = el.getBoundingClientRect();
          if (r.right > box.right + 0.5 || r.left < box.left - 0.5) out.push(el.getAttribute('data-diagram-input') ?? el.tagName);
          if (el.scrollWidth > el.clientWidth + 1) out.push(`scroll:${el.tagName}`);
        }
        return { out, scroll: root.scrollWidth - root.clientWidth };
      });
      assert.deepEqual(bad.out, []);
      assert.ok(bad.scroll <= 1, 'the dialog does not scroll sideways');
    } finally { await ui.close(); }
  });
}

test('V4 (REQ-594g): the total RAG dot reads the plausible range the AI review returned (plan.review.anchor)', async () => {
  const plan = { ...PLAN4, review: { approved: true, amount: 50000, anchor: { low: 1000, high: 100000, typical: 50000 } } };
  const { ui, card, page } = await openCard((app) => mount(app, plan));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:time_saved');
    await ready(page);
    assert.equal(await dialog.locator('[data-value-charts] [data-value-total]').getAttribute('data-rag'), 'red', 'about 1.56M a year is over twice the reviewed high of 100k');
  } finally { await ui.close(); }
});

// REQ-594g (C65 hi2): an input change moves the chart, and the RAG colour on its number follows the new value, not only the formula box.
test('V5 (REQ-594g): changing an input moves the chart total and its RAG dot (red at 1.56M, green after the cost per hour drops to 1)', async () => {
  const plan = { ...PLAN4, review: { approved: true, amount: 50000, anchor: { low: 1000, high: 100000, typical: 50000 } } };
  const { ui, card, page } = await openCard((app) => mount(app, plan));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:time_saved');
    await ready(page);
    const total = dialog.locator('[data-value-charts] [data-value-total]');
    const before = await total.textContent();
    assert.equal(await total.getAttribute('data-rag'), 'red');
    assert.equal(await dialog.locator('[data-value-charts] [data-rag-dot="red"]').count() > 0, true, 'the number carries a red dot');
    await dialog.locator('[data-ask="cost_per_hour"] input[type=number]').fill('1');
    await page.waitForFunction((b) => document.querySelector('[data-value-charts] [data-value-total]')?.textContent !== b, before, { timeout: 15000 });
    assert.equal(await total.getAttribute('data-rag'), 'green', '8352 x 1 x 1.8 x 1 = 15k is inside the reviewed range');
  } finally { await ui.close(); }
});

// REQ-594g (C65 hi3, D-C65-14): the bar shapes move with the inputs, the move is a short transition that reduced motion turns off, and each chart set is headed by the use case.
const REVIEWED = { ...PLAN4, review: { approved: true, amount: 50000, anchor: { low: 1000, high: 100000, typical: 50000 } } };
const barBox = (dialog) => dialog.locator('[data-chart-kind="cost_waterfall"] [role="img"] > span').first().evaluate((el) => el.getBoundingClientRect().width);
const openKind = async (page, card) => { const dialog = await openWizard(page, card); await goTo(dialog, 'driver:time_saved'); await ready(page); await dialog.locator('[data-value-charts] [data-chart-kind="cost_waterfall"] [role="img"] > span').first().waitFor({ timeout: 15000 }); return dialog; };

test('V6a (REQ-594g): a bar grows and shrinks with its input, drawn against the review range and not against the largest bar', async () => {
  const { ui, card, page } = await openCard((app) => mount(app, REVIEWED));
  try {
    const dialog = await openKind(page, card);
    const before = await barBox(dialog);
    await dialog.locator('[data-ask="cost_per_hour"] input[type=number]').fill('1');
    await page.waitForFunction(async (b) => { const w = document.querySelector('[data-chart-kind="cost_waterfall"] [role="img"] > span')?.getBoundingClientRect().width; return w !== undefined && Math.abs(w - b) > 5; }, before, { timeout: 15000 });
    await page.waitForTimeout(500); assert.ok(await barBox(dialog) < before * 0.5, `the bar shrank from ${before}`);
  } finally { await ui.close(); }
});

test('V6b (REQ-594g): the bar move is a transition of 300 ms or less, and 0 under reduced motion', async () => {
  const dur = (dialog) => dialog.locator('[data-chart-kind="cost_waterfall"] [role="img"] > span').first().evaluate((el) => getComputedStyle(el).transitionDuration);
  for (const [mode, ok] of [['no-preference', (d) => d > 0 && d <= 0.3], ['reduce', (d) => d === 0]]) {
    const { ui, card, page } = await openCard((app) => mount(app, REVIEWED));
    try {
      await page.emulateMedia({ reducedMotion: mode });
      const d = parseFloat(await dur(await openKind(page, card)));
      assert.ok(ok(d), `${mode}: transition-duration is ${d}s`);
    } finally { await ui.close(); }
  }
});

test('V6c (REQ-594g): each chart is headed by the use case name and its top driver', async () => {
  const { ui, card, page } = await openCard((app) => mount(app, REVIEWED));
  try {
    const dialog = await openKind(page, card);
    const name = (await dialog.getAttribute('aria-label') ?? (await text(dialog.locator('h2').first()))).replace(/^Calculating Value at Stake for /, '');
    const heads = await dialog.locator('[data-value-charts] [data-chart-heading]').allInnerTexts();
    assert.ok(heads.length > 0 && name.length > 0);
    for (const h of heads) assert.ok(h.includes(name) && h.includes('Time saved'), `heading "${h}" holds "${name}" and the top driver`);
  } finally { await ui.close(); }
});
