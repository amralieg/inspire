import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { actBody, appInfo, DECIDE, HISTORY, lister, openApp, PERSON, prefsFirst, ROWS, serveDist, SUMMARY, TABLE, tracked } from './harness.mjs';

// REQ-542 (W-4): the One-by-One wizard. Click only, 1280x800, every /api route mocked. The focus spec comes from focus_defaults.json,
// re-bound to the fixture columns (server/public_page drops focus_spec, so the test puts it on the page the way the AI will write it).
const DEFAULTS = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'focus_defaults.json'), 'utf8')).defaults;
const COLUMNS = { label: 'entity_label', group: 'category', value: 'value', before: 'before', after: 'after', threshold: 'threshold', when: 'as_of_date' };
const rebind = (kind) => {
  const spec = structuredClone(DEFAULTS[kind]);
  spec.queue.order.column = COLUMNS[spec.queue.order.column];
  spec.queue.cohort_column = COLUMNS[spec.queue.cohort_column];
  spec.queue.filter = "status = 'open'";
  for (const step of spec.steps) for (const [role, column] of Object.entries(step.visual.bind)) step.visual.bind[role] = COLUMNS[column];
  return spec;
};
const ALLOCATION = rebind('allocation');
const ANOMALY = rebind('anomaly');
const MY = 'inspire-app-my';
const PREFS = { workMode: 'auto', help: 'expert', motion: 'calm' };
const STILL = (p) => p.emulateMedia({ reducedMotion: 'reduce' });

// Three open records, neutral names, every column the two specs bind.
const THREE = ROWS.slice(0, 3).map((r, i) => ({ ...r, value: 300 - i * 50, before: 120 + i * 10, after: 90 + i * 10, threshold: 200, category: ['Books', 'Books', 'Music'][i],
  _inspire_status: null, _inspire_owner: null }));
const label = (i) => THREE[i].entity_label;

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const compareReply = (mode, n) => ({ mode, measure: 'value', direction: 'higher', this: { key: 'R001', x: 300 },
  points: Array.from({ length: n }, (_, i) => ({ key: `P${i}`, name: `Peer ${i + 1}`, x: 100 + i * 30, ...(mode === 'history' ? { t: `2026-0${i + 1}-01` } : {}) })),
  band: [150, 260], n, note: `Compared with ${n} others.` });

async function openFocus({ spec = ALLOCATION, routes = {}, reduced = false, noSpec = false, info = appInfo(DECIDE, 1, TABLE) } = {}) {
  if (!noSpec) info.pages[0].focus_spec = spec;
  const wired = tracked({ records: lister(THREE, { actions: true, changes: true, summary: SUMMARY }), 'records/history': ({ json, url }) => json(200, { ...HISTORY, record_key: url.searchParams.get('record_key') }),
    'records/compare': ({ json, url, seen }) => { (seen.compares ||= []).push(Object.fromEntries(url.searchParams)); return json(200, compareReply(url.searchParams.get('mode'), 4)); },
    'genie/ask': ({ route, json, seen }) => { seen.asks.push(route.request().postDataJSON()); return json(200, { conversation_id: 'c1', message_id: 'm1' }); },
    'genie/message': ({ json }) => json(200, { state: 'done', text: 'Reprice the first one before the others.', sql: 'SELECT 1', truncated: false,
      columns: [{ name: 'entity_label', type: 'STRING' }, { name: 'value', type: 'DOUBLE' }], rows: [{ entity_label: label(0), value: 300 }, { entity_label: label(1), value: 250 }] }),
    ...routes });
  const opened = await openApp(browser, served.base, info, { routes: wired.routes, hash: '#/n01_u05/work', width: 1280, height: 800, timezone: 'Asia/Dubai',
    watch: async (page) => { await prefsFirst(MY, PERSON, PREFS)(page); if (reduced) await STILL(page); } });
  return { ...opened, calls: wired.calls };
}
const wizard = (page) => page.locator('section[data-focus]');
const stepBox = (page) => page.locator('[data-focus-step]');
const button = (page, name) => page.getByRole('button', { name, exact: true });
const at = (page, text) => page.waitForFunction((t) => document.querySelector('[data-focus-count]')?.textContent.trim() === t, text);
const stepId = (page) => stepBox(page).getAttribute('data-step-id');

for (const [kind, spec, block] of [['allocation', ALLOCATION, 'before_after'], ['anomaly', ANOMALY, 'strip']]) {
  test(`(a) ${kind}: the page opens One by one at "Item 1 of 3" and step 1 draws an svg with marks, never "No data to draw"`, async () => {
    const { page, context } = await openFocus({ spec });
    await wizard(page).waitFor();
    await at(page, 'Item 1 of 3');
    assert.equal(await button(page, 'One by one').getAttribute('aria-pressed'), 'true');
    assert.equal(await stepBox(page).locator('[data-focus-question]').innerText(), spec.steps[0].question);
    const viz = stepBox(page).locator(`[data-viz="${block}"]`);
    await viz.waitFor();
    assert.ok(await viz.locator('svg').count() >= 1, 'the block is an svg');
    assert.ok(await viz.locator('svg .vz-mark').count() > 0, 'the svg has marks');
    assert.equal(await page.getByText('No data to draw').count(), 0);
    assert.equal(await page.locator('[data-focus-dots] [data-dot]').count(), 3, 'one dot per step');
    await context.close();
  });
}

test('(a2) REQ-766: the wizard asks for the same open work as the Work list (window all), so held back records are never queued', async () => {
  // A held back record is kept off the to fix list and records/act answers 409 for it; the server leaves it out of every windowed list.
  const asked = [];
  const { page, context } = await openFocus({ routes: { records: ({ route, json, seen }) => {
    const body = route.request().postDataJSON();
    asked.push(body);
    seen.records.push(body);
    return json(200, { rows: THREE.slice(body.offset, body.offset + body.limit), total: 3, offset: body.offset, limit: body.limit, actions: true, changes: true,
      summary: SUMMARY, errors: {}, window: body.window ? { window: body.window, limit: null, shown: 3, more: 0, today: '2026-10-27' } : null });
  } } });
  await wizard(page).waitFor();
  await at(page, 'Item 1 of 3');
  const wizardAsks = asked.filter((b) => !b.limit || b.limit > 1);
  assert.ok(wizardAsks.length > 0, 'the wizard loaded its records');
  for (const body of wizardAsks) assert.equal(body.window, 'all', `the wizard list is the windowed Work list: ${JSON.stringify(body)}`);
  await context.close();
});

test('(b) Next and Back move between steps, and Skip item goes to item 2', async () => {
  const { page, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  assert.equal(await stepId(page), 's1');
  await button(page, 'Next').click();
  assert.equal(await stepId(page), 's2');
  await button(page, 'Back').click();
  assert.equal(await stepId(page), 's1');
  for (const name of ['Back', 'Skip item', 'Switch to All records']) assert.equal(await button(page, name).isVisible(), true, `${name} is always visible`);
  await button(page, 'Skip item').click();
  await at(page, 'Item 2 of 3');
  assert.equal(await stepId(page), 's1', 'a new item starts at step 1');
  await context.close();
});

// C72-GENAPP-NODECISION REQ-445: the decision is on the card at every step, not only the last (must fail before: only step 3 had it).
test('(c0) Mark done, Not an issue, Snooze and Assign show on every step of the card', async () => {
  const { page, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  for (const id of ['s1', 's2', 's3']) {
    assert.equal(await stepId(page), id);
    for (const name of ['Mark done', 'Not an issue', 'Snooze for later', 'Assign to someone']) assert.equal(await button(page, name).isVisible(), true, `${name} on ${id}`);
    if (id !== 's3') await button(page, 'Next').click();
  }
  await context.close();
});

test('(c) a decide choice calls the action route once with the right action and record, then item 2 slides in', async () => {
  const { page, calls, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  assert.equal(await stepId(page), 's3');
  await button(page, 'Mark done').click();
  await at(page, 'Item 2 of 3');
  assert.equal(calls.acts.length, 1, 'one write');
  assert.deepEqual(calls.acts[0].record_keys, [THREE[0].record_key]);
  assert.equal(calls.acts[0].values.action_status, 'Done');
  assert.equal(await page.locator('[data-focus-item]').getAttribute('data-key'), THREE[1].record_key);
  await context.close();
});

// REQ-766 REQ-537: the server refuses an act without seen (the valid_from_us of the version the person saw), so every Mark done must carry one per record_key.
test('C47-CUJ-C-F22: (c2) Mark done on three items sends seen for each record_key and the queue advances item by item', async () => {
  const { page, calls, context } = await openFocus();
  for (let i = 0; i < 3; i++) {
    await at(page, `Item ${i + 1} of 3`);
    await button(page, 'Next').click();
    await button(page, 'Next').click();
    await button(page, 'Mark done').click();
    await page.waitForFunction((n) => document.querySelector('[data-focus-summary]') || document.querySelector('[data-focus-count]')?.textContent.includes(`Item ${n} of 3`), i + 2);
    assert.equal(calls.acts.length, i + 1);
    assert.deepEqual(calls.acts[i].seen, { [THREE[i].record_key]: String(THREE[i]._inspire_version) }, `item ${i + 1} sends seen`);
  }
  await context.close();
});

test('(d) a 409 from the action route shows its plain message, stays on the item and does not advance', async () => {
  const { page, context } = await openFocus({ routes: { 'records/act': ({ route, json }) => { actBody(route); return json(409, { error: 'Someone else changed this record. Reload to see it.' }); } } });
  await at(page, 'Item 1 of 3');
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  await button(page, 'Mark done').click();
  await page.getByText('Someone else changed this record. Reload to see it.').waitFor();
  assert.equal((await page.locator('[data-focus-count]').innerText()).trim(), 'Item 1 of 3');
  assert.equal(await stepId(page), 's3');
  await context.close();
});

test('(e) the compare toggle draws the mocked points for population then cohort, and a 404 hides the toggle', async () => {
  const { page, seen, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  await button(page, 'Next').click();
  assert.equal(await stepId(page), 's2');
  const chart = page.locator('[data-focus-compare-chart]');
  await button(page, 'Population').click();
  await chart.locator('svg').waitFor();
  assert.equal(await chart.locator('svg circle.vz-mark').count(), 4 + 1, 'four points plus this record');
  await button(page, 'Cohort').click();
  await page.waitForFunction(() => document.querySelector('[data-focus-compare-chart]')?.getAttribute('data-mode') === 'cohort');
  assert.equal(await chart.locator('svg circle.vz-mark').count(), 4 + 1);
  const modes = seen.compares.map((q) => q.mode);
  assert.ok(modes.includes('population') && modes.includes('cohort'), `asked ${modes}`);
  const cohort = seen.compares.find((q) => q.mode === 'cohort');
  assert.equal(cohort.page, 'n01_u05');
  assert.equal(cohort.record_key, THREE[0].record_key);
  assert.equal(cohort.measure, 'value');
  assert.equal(cohort.cohort_column, 'category');
  await context.close();

  const gone = await openFocus({ routes: { 'records/compare': ({ json }) => json(404, { message: 'not found' }) } });
  await at(gone.page, 'Item 1 of 3');
  await button(gone.page, 'Next').click();
  await gone.page.locator('[data-focus-step][data-step-id="s2"]').waitFor();
  await gone.page.waitForFunction(() => !document.querySelector('[data-focus-compare]'));
  assert.equal(await gone.page.locator('[data-focus-compare]').count(), 0, 'the toggle is hidden');
  await gone.context.close();
});

test('(f) Ask Genie in place shows the mocked answer inside the step container, scoped to the item', async () => {
  const { page, seen, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  await button(page, ALLOCATION.steps[0].ask[0]).click();
  const answer = stepBox(page).locator('[data-focus-answer]');
  await answer.getByText('Reprice the first one before the others.').waitFor();
  assert.ok(await answer.locator('.gd-bars').count() > 0, 'the guided-answer step renderer drew the ranking');
  assert.equal(seen.asks.length, 1);
  assert.ok(seen.asks[0].question.startsWith(label(0)), `the question names the item: ${seen.asks[0].question}`);
  assert.ok(seen.asks[0].question.includes(ALLOCATION.steps[0].ask[0]));
  assert.equal(seen.asks[0].record_key, THREE[0].record_key);
  await context.close();
});

test('(g) Switch to All records keeps the item open in the drawer with the same steps stacked, and switching back returns to the same item and step', async () => {
  const { page, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  await button(page, 'Skip item').click();
  await at(page, 'Item 2 of 3');
  await button(page, 'Next').click();
  assert.equal(await stepId(page), 's2');
  await button(page, 'Switch to All records').click();
  const stack = page.locator('[data-focus-stack]');
  await stack.waitFor();
  assert.equal(await button(page, 'All records').getAttribute('aria-pressed'), 'true');
  await page.waitForFunction((t) => document.querySelector('dialog.drawer')?.innerText.includes(t), label(1)); // the drawer opens on the key first, its row arrives with the records
  assert.ok((await page.locator('dialog.drawer').innerText()).includes(label(1)), 'the drawer is the second item');
  for (const step of ALLOCATION.steps) assert.equal(await stack.getByText(step.question, { exact: true }).count(), 1, step.question);
  assert.equal(await stack.locator('[data-focus-step]').count(), 3);
  await button(page, 'One by one').click();
  await at(page, 'Item 2 of 3');
  assert.equal(await stepId(page), 's2');
  await context.close();
});

test('(g3) the drawer stack offers the compare toggle on a step that has one, and each mode draws the server points', async () => {
  const { page, seen, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  await button(page, 'Switch to All records').click();
  const stack = page.locator('[data-focus-stack]');
  await stack.waitFor();
  const chart = stack.locator('[data-focus-compare-chart]');
  await button(page, 'Population').click();
  await chart.locator('svg').waitFor();
  assert.equal(await chart.locator('svg circle.vz-mark').count(), 4 + 1, 'four points plus this record');
  assert.ok(seen.compares.some((q) => q.mode === 'population' && q.record_key === THREE[0].record_key));
  await context.close();
});

test('(g5) REQ-766: a compare on a before_after step (no value role) measures the after column, never the string "undefined"', async () => {
  const spec = structuredClone(ALLOCATION);
  const step = spec.steps[0];
  assert.equal(step.visual.block, 'before_after');
  step.visual.compare = 'population'; step.visual.default_compare = true;
  const { page, seen, context } = await openFocus({ spec });
  await at(page, 'Item 1 of 3');
  await page.locator('[data-focus-compare-chart] svg').waitFor();
  const first = seen.compares[0];
  assert.equal(first.mode, 'population');
  assert.equal(first.measure, 'after', `measure sent: ${first.measure}`);
  assert.ok(!seen.compares.some((q) => q.measure === 'undefined'));
  await context.close();
});

test('(g4) a step whose rows cannot be drawn is hidden in the drawer stack, never shown as "No data to draw"', async () => {
  const blank = THREE.map((r) => ({ ...r, before: null, after: null }));
  const { page, context } = await openFocus({ routes: { records: lister(blank, { actions: true, changes: true, summary: SUMMARY }) } });
  await at(page, 'Item 1 of 3');
  await button(page, 'Switch to All records').click();
  const stack = page.locator('[data-focus-stack]');
  await stack.waitFor();
  assert.equal(await stack.getByText('No data to draw').isVisible().catch(() => false), false);
  await stack.locator('[data-viz="gauge"] svg').first().waitFor({ timeout: 15000 }).catch(() => {}); // the chart code loads in its own chunk
  assert.equal(await stack.locator('[data-viz="gauge"] svg').count(), 1, 'the other charts still draw');
  await context.close();
});

test('(g2) the One by one / All records toggle in the bar keeps the current item and step', async () => {
  const { page, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  await button(page, 'Skip item').click();
  await at(page, 'Item 2 of 3');
  await button(page, 'Next').click();
  await button(page, 'All records').click();
  await page.locator('[data-focus-stack]').waitFor({ state: 'detached' }).catch(() => {});
  await button(page, 'One by one').click();
  await at(page, 'Item 2 of 3');
  assert.equal(await stepId(page), 's2');
  await context.close();
});

test('(h) the finish summary counts what was done and skipped after the last item', async () => {
  const { page, context } = await openFocus({ routes: { records: lister(THREE.slice(0, 2), { actions: true, changes: true, summary: SUMMARY }) } });
  await at(page, 'Item 1 of 2');
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  await button(page, 'Mark done').click();
  await at(page, 'Item 2 of 2');
  await button(page, 'Skip item').click();
  const summary = page.locator('[data-focus-summary]');
  await summary.waitFor();
  assert.equal(await summary.locator('[data-sum="done"] b').innerText(), '1');
  assert.equal(await summary.locator('[data-sum="skipped"] b').innerText(), '1');
  await context.close();
});

test('(h2) 131 open records load in pages of at most 100 and the wizard opens at "Item 1 of 131"', async () => {
  const many = Array.from({ length: 131 }, (_, i) => ({ ...THREE[i % 3], entity_id: `M${i}`, record_key: `M${i}`, _inspire_key: `M${i}`, entity_label: `Item ${i}`, value: 1000 - i }));
  const asked = [];
  const capped = ({ route, json }) => {
    const body = route.request().postDataJSON();
    asked.push(body.limit);
    if (!(body.limit >= 1 && body.limit <= 100)) return json(400, { detail: 'limit must be a whole number from 1 to 100' });
    return json(200, { rows: many.slice(body.offset, body.offset + body.limit), total: many.length, offset: body.offset, limit: body.limit, actions: true, changes: true, summary: SUMMARY, errors: {}, window: null });
  };
  const { page, context } = await openFocus({ routes: { records: capped } });
  await button(page, 'One by one').click();
  await at(page, 'Item 1 of 131');
  assert.ok(asked.length >= 2 && asked.every((n) => n <= 100), `asked ${asked}`);
  await context.close();
});

test('(i) a page without a focus spec has no One by one toggle and shows the list', async () => {
  const { page, context } = await openFocus({ noSpec: true });
  await page.waitForFunction(() => document.querySelectorAll('.card--table tbody tr').length > 0);
  assert.equal(await page.getByRole('button', { name: 'One by one', exact: true }).count(), 0);
  assert.equal(await wizard(page).count(), 0);
  await context.close();
});

test('(j) with reduced motion nothing in the step has a transition or animation duration above 0', async () => {
  const { page, context } = await openFocus({ reduced: true });
  await at(page, 'Item 1 of 3');
  await stepBox(page).locator('[data-viz]').waitFor();
  const longest = await page.evaluate(() => {
    const secs = (v) => v.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 0.001 : 1)).reduce((a, b) => Math.max(a, b), 0);
    return [...document.querySelectorAll('[data-focus-step], [data-focus-step] *')].map((el) => {
      const s = getComputedStyle(el);
      return Math.max(secs(s.transitionDuration), secs(s.animationName === 'none' ? '0s' : s.animationDuration));
    }).reduce((a, b) => Math.max(a, b), 0);
  });
  assert.equal(longest, 0);
  assert.equal(await stepBox(page).locator('[data-viz]').first().getAttribute('data-motion-state'), 'static');
  await context.close();
});

// RC11K-K06-01: a forecast-contract page is not a queue (modes.js), so Page.jsx never mounts Focus and the mode switch for it, though the page carries a focus spec.
test('(k) a forecast-contract page that carries a focus spec offers One by one on Work, like a queue page', async () => {
  const info = appInfo(DECIDE, 1, TABLE);
  info.pages[0].layout = { id: 'forecast_cockpit', contract: 'forecast' };
  const { page, context } = await openFocus({ info });
  await page.waitForLoadState('networkidle');
  await page.locator('main h1, main h2').first().waitFor();
  assert.equal(await button(page, 'One by one').count(), 1, 'the One by one / All records switch is on the page');
  assert.equal(await wizard(page).count(), 1, 'the wizard opens at item 1');
  await context.close();
});

// REQ-537: after Skip item, Mark done on item 2 carries item 2's own record_key and version, not the skipped item's.
test('REQ-537: Mark done on item 2 after Skip item sends seen for item 2 only', async () => {
  const { page, calls, context } = await openFocus();
  await at(page, 'Item 1 of 3');
  await button(page, 'Skip item').click();
  await at(page, 'Item 2 of 3');
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  await button(page, 'Mark done').click();
  await page.waitForFunction(() => document.querySelector('[data-focus-count]')?.textContent.includes('Item 3 of 3') || document.querySelector('[data-focus-summary]'));
  assert.equal(calls.acts.length, 1);
  assert.deepEqual(calls.acts[0].record_keys, [THREE[1].record_key]);
  assert.deepEqual(calls.acts[0].seen, { [THREE[1].record_key]: String(THREE[1]._inspire_version) });
  await context.close();
});
