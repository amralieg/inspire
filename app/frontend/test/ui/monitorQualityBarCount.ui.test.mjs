import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { qualityBarCountText } from '../../src/lib/qualityBarWording.js';

test.after(closeBrowser);

const HOUR = 60 * 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();

// REQ-165: Monitor reads the same live run figures as Review, so a finished run shows one quality count on both pages,
// even when the count stored with the run (results_json.quality_bar) is stale.
test('Monitor shows the run figures count that Review shows, not the stale stored quality bar', async () => {
  const mount = (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: {
      session_id: '42', business_name: 'Acme Retail', create_at: ago(HOUR), completed_percent: 100, completed_on: ago(20 * 60 * 1000), last_updated: ago(20 * 60 * 1000),
      processing_status: 'done', results_json: { run_status: 'success', quality_bar: { found: 1, meets: 0, mode: 'Good' } } } }));
    app.get('/api/inspire/steps', (req, res) => res.json({ steps: [] }));
    app.get('/api/inspire/run-figures', (_req, res) => res.json({ total: 21, meets: 8, below: 13, high: 3 }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'SUCCESS',
      start_time: Date.now() - HOUR, end_time: Date.now() - 20 * 60 * 1000, tasks: [] }));
  };
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    const counts = ui.page.locator('[data-testid="monitor-bar-counts"]');
    await counts.waitFor({ timeout: 15000 });
    await ui.page.waitForFunction((want) => document.querySelector('[data-testid="monitor-bar-counts"]')?.textContent.includes(want), qualityBarCountText(21, 8, 'Good'), { timeout: 15000 });
    assert.equal((await counts.innerText()).trim(), qualityBarCountText(21, 8, 'Good'));
  } finally {
    await ui.close();
  }
});

// REQ-165 (b21): until run-figures answers, the bar line shows no count; it never shows the stored 1/0 the API contradicts.
test('Monitor never shows the stored quality bar count while run figures are loading', async () => {
  const mount = (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: {
      session_id: '42', business_name: 'Acme Retail', create_at: ago(HOUR), completed_percent: 100, completed_on: ago(20 * 60 * 1000), last_updated: ago(20 * 60 * 1000),
      processing_status: 'done', results_json: { run_status: 'success', quality_bar: { found: 1, meets: 0, mode: 'Good' } } } }));
    app.get('/api/inspire/steps', (req, res) => res.json({ steps: [] }));
    app.get('/api/inspire/run-figures', (_req, res) => setTimeout(() => res.json({ total: 21, meets: 8, below: 13, high: 3 }), 2500));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'SUCCESS',
      start_time: Date.now() - HOUR, end_time: Date.now() - 20 * 60 * 1000, tasks: [] }));
  };
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    await ui.page.evaluate(() => {
      window.__barTexts = [];
      const read = () => { const t = document.querySelector('[data-testid="monitor-bar-counts"]')?.textContent.trim(); if (t && window.__barTexts[window.__barTexts.length - 1] !== t) window.__barTexts.push(t); };
      new MutationObserver(read).observe(document.body, { childList: true, subtree: true, characterData: true });
      read();
    });
    const want = qualityBarCountText(21, 8, 'Good');
    await ui.page.waitForFunction((w) => document.querySelector('[data-testid="monitor-bar-counts"]')?.textContent.includes(w), want, { timeout: 15000 });
    const texts = await ui.page.evaluate(() => window.__barTexts);
    assert.ok(texts.length >= 1);
    assert.ok(texts.every((t) => !t.includes('0 of 1')), `stored count shown: ${JSON.stringify(texts)}`);
    assert.equal(texts[texts.length - 1], want);
  } finally {
    await ui.close();
  }
});

// REQ-165: a session without completed_on (stopped or older) reads the same run figures; with none, the stored bar stands.
for (const [name, figs, want] of [
  ['shows the run figures count', (_req, res) => res.json({ total: 21, meets: 8, below: 13, high: 3 }), qualityBarCountText(21, 8, 'Good')],
  ['falls back to the stored bar when run figures are missing', (_req, res) => res.status(404).json({}), qualityBarCountText(1, 0, 'Good')],
]) {
  test(`Monitor, session without completed_on, ${name}`, async () => {
    const mount = (app) => {
      app.get('/api/inspire/session', (_req, res) => res.json({ session: {
        session_id: '42', business_name: 'Acme Retail', create_at: ago(HOUR), completed_percent: 100, last_updated: ago(20 * 60 * 1000),
        processing_status: 'done', results_json: { run_status: 'success', quality_bar: { found: 1, meets: 0, mode: 'Good' } } } }));
      app.get('/api/inspire/steps', (req, res) => res.json({ steps: [] }));
      app.get('/api/inspire/run-figures', figs);
      app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'SUCCESS',
        start_time: Date.now() - HOUR, end_time: Date.now() - 20 * 60 * 1000, tasks: [] }));
    };
    const ui = await openUi('monitor', {}, '', { mount });
    try {
      const counts = ui.page.locator('[data-testid="monitor-bar-counts"]');
      await counts.waitFor({ timeout: 15000 });
      await ui.page.waitForFunction((w) => document.querySelector('[data-testid="monitor-bar-counts"]')?.textContent.includes(w), want, { timeout: 15000 });
      assert.equal((await counts.innerText()).trim(), want);
    } finally {
      await ui.close();
    }
  });
}

// REQ-165 (b22): Arriving now / Use cases takes its final count from the run figures too: never the stored 1, ends at 21.
test('Monitor use-case list never shows the stored count while run figures load and ends at the run figures count', async () => {
  const mount = (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: {
      session_id: '42', business_name: 'Acme Retail', create_at: ago(HOUR), completed_percent: 100, completed_on: ago(20 * 60 * 1000), last_updated: ago(20 * 60 * 1000),
      processing_status: 'done', results_json: { run_status: 'success', quality_bar: { found: 1, meets: 0, mode: 'Good' } } } }));
    app.get('/api/inspire/steps', (req, res) => res.json({ steps: [{ step_id: '21', session_id: '42', stage_name: 'Use Case Generation', step_name: 'go/inspire is working on use case generation', sub_step_name: 'Completed: batch 1', status: 'ended_success', message: '', progress_increment: 0,
      last_updated: ago(30 * 60 * 1000), result_json: { prompt_name: 'BASE_USE_CASE_GEN_PROMPT', use_cases_count: 3, use_cases: [{ id: 'N01-U01', name: 'Cut stock-outs' }, { id: 'N01-U02', name: 'Spot late suppliers' }, { id: 'N01-U03', name: 'Reprice slow sellers' }] } }] }));
    app.get('/api/inspire/run-figures', (_req, res) => setTimeout(() => res.json({ total: 21, meets: 8, below: 13, high: 3 }), 2500));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'SUCCESS',
      start_time: Date.now() - HOUR, end_time: Date.now() - 20 * 60 * 1000, tasks: [] }));
  };
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    await ui.page.evaluate(() => {
      window.__arrTexts = [];
      const read = () => { const t = document.querySelector('[data-testid="live-use-case-count"]')?.textContent.trim(); if (t && window.__arrTexts[window.__arrTexts.length - 1] !== t) window.__arrTexts.push(t); };
      new MutationObserver(read).observe(document.body, { childList: true, subtree: true, characterData: true });
      read();
    });
    await ui.page.waitForFunction(() => /\b21\b/.test(document.querySelector('[data-testid="live-use-case-count"]')?.textContent || ''), null, { timeout: 15000 });
    const texts = await ui.page.evaluate(() => window.__arrTexts);
    assert.ok(texts.every((t) => !/\b1\b/.test(t)), `stored count shown: ${JSON.stringify(texts)}`);
    assert.match(texts[texts.length - 1], /\b21\b/);
  } finally {
    await ui.close();
  }
});
