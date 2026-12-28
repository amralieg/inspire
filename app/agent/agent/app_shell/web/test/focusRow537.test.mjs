import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { appInfo, DECIDE, HISTORY, lister, openApp, PERSON, prefsFirst, ROWS, serveDist, SUMMARY, TABLE, tracked } from './harness.mjs';
import { stepsOf } from '../src/focus.js';

const DEFAULTS = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'focus_defaults.json'), 'utf8')).defaults;
const COLUMNS = { label: 'entity_label', group: 'category', value: 'value', before: 'before', after: 'after', threshold: 'threshold', when: 'as_of_date', source: 'source', target: 'target', stage: 'stage' };
const rebind = (kind) => {
  const spec = structuredClone(DEFAULTS[kind]);
  spec.queue.order.column = COLUMNS[spec.queue.order.column];
  spec.queue.cohort_column = COLUMNS[spec.queue.cohort_column];
  spec.queue.filter = "status = 'open'";
  for (const step of spec.steps) for (const [role, column] of Object.entries(step.visual.bind)) step.visual.bind[role] = COLUMNS[column];
  return spec;
};
const THREE = ROWS.slice(0, 3).map((r, i) => ({ ...r, value: 300 - i * 50, before: 120 + i * 10, after: 90 + i * 10, threshold: 200, category: ['Books', 'Books', 'Music'][i],
  source: r.entity_label, target: ['Peer A', 'Peer B', 'Peer C'][i], stage: ['Seen', 'Open', 'Closed'][i], _inspire_status: null, _inspire_owner: null }));
const MY = 'inspire-app-my';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const compareReply = (mode) => ({ mode, measure: 'value', direction: 'higher', this: { key: 'R001', x: 300 },
  points: Array.from({ length: 4 }, (_, i) => ({ key: `P${i}`, name: `Peer ${i + 1}`, x: 100 + i * 30, ...(mode === 'history' ? { t: `2026-0${i + 1}-01` } : {}) })), band: [150, 260], n: 4, note: 'x' });

async function openFocus(spec, { prefs = { workMode: 'auto', help: 'guide', motion: 'calm' }, reduced = false } = {}) {
  const info = appInfo(DECIDE, 1, TABLE);
  info.pages[0].focus_spec = spec;
  const wired = tracked({ records: lister(THREE, { actions: true, changes: true, summary: SUMMARY }), 'records/history': ({ json, url }) => json(200, { ...HISTORY, record_key: url.searchParams.get('record_key') }),
    'records/compare': ({ json, url, seen }) => { (seen.compares ||= []).push(Object.fromEntries(url.searchParams)); return json(200, compareReply(url.searchParams.get('mode'))); } });
  const opened = await openApp(browser, served.base, info, { routes: wired.routes, hash: '#/n01_u05/work', width: 1280, height: 800, timezone: 'Asia/Dubai',
    watch: async (page) => { await prefsFirst(MY, PERSON, prefs)(page); if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' }); } });
  await opened.page.locator('section[data-focus]').waitFor();
  return opened;
}
const button = (page, name) => page.getByRole('button', { name, exact: true });

test('REQ-537 every kind of use case ships a 2 to 3 step wizard (never above 5), each step one question, an explainer term and Ask Genie questions', () => {
  const kinds = Object.keys(DEFAULTS);
  assert.ok(kinds.length >= 30, `${kinds.length} kinds`);
  for (const kind of kinds) {
    const steps = DEFAULTS[kind].steps;
    assert.ok(steps.length >= 2 && steps.length <= 3, `${kind}: ${steps.length} steps`);
    assert.equal(stepsOf(DEFAULTS[kind]).length, steps.length, `${kind}: the page accepts the spec`);
    assert.ok(steps.some((s) => s.terms.length >= 1), `${kind}: an explainer term`);
    for (const s of steps) {
      assert.match(s.question, /\?$/, `${kind}/${s.id}: one question`);
      assert.ok(s.ask.length >= 1, `${kind}/${s.id}: an Ask Genie question`);
      assert.ok(s.motion && s.motion !== 'none', `${kind}/${s.id}: a motion`);
    }
  }
});

test('REQ-537 every kind of use case opens One by One and draws its first step as an svg with marks, with its question', async () => {
  for (const kind of Object.keys(DEFAULTS)) {
    const spec = rebind(kind);
    const { page, context } = await openFocus(spec);
    try {
      assert.equal(await page.locator('[data-focus-step] [data-focus-question]').innerText(), spec.steps[0].question, kind);
      const viz = page.locator('[data-focus-step] [data-viz]').first();
      await viz.waitFor();
      assert.ok(await viz.locator('svg').count() >= 1, `${kind}: an svg`);
      assert.equal(await page.getByText('No data to draw').count(), 0, `${kind}: drawn`);
      assert.equal(await page.locator('[data-focus-dots] [data-dot]').count(), spec.steps.length, `${kind}: one dot per step`);
    } finally { await context.close(); }
  }
});

test('REQ-537 a step carries an explainer: its term opens the explanation tied to this record', async () => {
  const spec = rebind('allocation');
  const { page, context } = await openFocus(spec);
  await page.locator('[data-focus-line]').waitFor();
  assert.ok((await page.locator('[data-focus-line]').innerText()).length > 0, 'the plain answer line');
  const chip = page.locator('[data-focus-step] [data-term-chip]').first();
  assert.equal(await chip.innerText(), spec.steps[0].terms[0]);
  await chip.click();
  const box = page.locator('[data-explainer]');
  await box.waitFor();
  assert.ok(await box.locator('svg').count() >= 1, 'a drawn explanation');
  assert.ok((await box.locator('[data-explainer-record]').innerText()).includes(spec.steps[0].question), 'tied to this step and record');
  await context.close();
});

test('REQ-537 animation: the step block runs its motion by default and is static under reduced motion', async () => {
  const spec = rebind('allocation');
  const on = await openFocus(spec);
  const viz = on.page.locator('[data-focus-step] [data-viz]').first();
  await viz.waitFor();
  assert.equal(await viz.getAttribute('data-motion-state'), 'running');
  assert.equal(await viz.getAttribute('data-motion'), spec.steps[0].motion);
  await on.context.close();
  const off = await openFocus(spec, { reduced: true });
  const still = off.page.locator('[data-focus-step] [data-viz]').first();
  await still.waitFor();
  assert.equal(await still.getAttribute('data-motion-state'), 'static');
  await off.context.close();
});

test('REQ-537 compare against other records: History, Picked (several records) and Population each ask the server in that mode and draw it', async () => {
  const spec = rebind('allocation');
  const { page, seen, context } = await openFocus(spec);
  await button(page, 'Next').click();
  await page.locator('[data-focus-step][data-step-id="s2"]').waitFor();
  const chart = page.locator('[data-focus-compare-chart]');
  for (const name of ['Picked', 'History', 'Population']) {
    await button(page, name).click();
    await page.waitForFunction((m) => document.querySelector('[data-focus-compare-chart]')?.getAttribute('data-mode') === m, name.toLowerCase());
    assert.ok(await chart.locator('svg .vz-mark').count() > 0, `${name} draws`);
  }
  const modes = seen.compares.map((q) => q.mode);
  for (const m of ['picked', 'history', 'population']) assert.ok(modes.includes(m), `asked ${m}: ${modes}`);
  const picked = seen.compares.find((q) => q.mode === 'picked');
  assert.ok(picked.keys || picked.others || Object.values(picked).some((v) => String(v).includes(THREE[1].record_key)), `picked sends the other records: ${JSON.stringify(picked)}`);
  await context.close();
});

test('REQ-537 the person can switch from One by One to All records, and each step offers Ask Genie in place', async () => {
  const spec = rebind('allocation');
  const { page, context } = await openFocus(spec);
  const ask = page.locator('[data-focus-step] .focus-ask');
  await ask.waitFor();
  assert.ok(await ask.locator('button.sugg').count() >= 1, 'Ask Genie questions sit in the step');
  const one = page.locator('[data-focus-mode] button', { hasText: 'One by one' });
  const all = page.locator('[data-focus-mode] button', { hasText: 'All records' });
  assert.equal(await one.getAttribute('aria-pressed'), 'true');
  await all.click();
  await page.locator('[data-focus-mode] button[aria-pressed="true"]', { hasText: 'All records' }).waitFor();
  assert.equal(await one.getAttribute('aria-pressed'), 'false');
  await page.locator('section[data-focus]').waitFor({ state: 'detached', timeout: 5000 });
  await context.close();
});
