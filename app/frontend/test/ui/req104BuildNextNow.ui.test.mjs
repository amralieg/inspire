import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { builtSpec } from './implementFixtures.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const uc = (id, name, table) => ({ id, use_case: name, name_with_technique: name, statement: name, primary_table: table, tables_involved: table });

async function mount(live) {
  const out = await build({
    stdin: { contents: "import * as React from 'react'; import { createRoot } from 'react-dom/client'; import { BuildNextStep } from './src/components/BuildNext.jsx'; window.__lib = { React, createRoot, BuildNextStep };", resolveDir: root, loader: 'jsx', sourcefile: 'req104-entry.jsx' },
    bundle: true, write: false, platform: 'browser', format: 'iife', logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
    define: { 'process.env.NODE_ENV': '"development"' },
  });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><body><div id="root"></div></body></html>');
  await page.addScriptTag({ content: out.outputFiles[0].text });
  await page.evaluate(({ spec, cases }) => {
    const { React, createRoot, BuildNextStep } = window.__lib;
    window.__posts = []; window.__custom = []; window.__built = [];
    const apiFetch = async (url) => {
      if (url.includes('/usecases')) return { usecases: cases };
      if (url.includes('/implement/history')) return { latest: [{ use_case_id: 'N01-U01', status: 'ready', live_spec_json: spec }] };
      if (url.includes('/implement/context')) return { business_name: 'Acme' };
      return { use_cases: {} };
    };
    const apiPostJson = async (url, body) => {
      window.__posts.push({ url, body });
      if (url.includes('/preflight')) return { checks: {} };
      return { ok: true };
    };
    createRoot(document.getElementById('root')).render(React.createElement(BuildNextStep, {
      apiFetch, apiPostJson, inspireDatabase: 'main.inspire', warehouseId: 'wh1', sessionId: '42', focusId: 'N01-U01', live: true,
      caseOf: (id) => cases.find((c) => c.id === id), onBuilt: (d) => window.__built.push(d), onBuildCustom: (u) => window.__custom.push(u.id),
    }));
  }, { spec: live, cases: [uc('N01-U01', 'Alpha', 'main.s.orders'), uc('N01-U02', 'Beta', 'main.s.orders'), uc('N01-U03', 'Gamma', 'main.s.other')] });
  return { page, browser };
}

test('REQ-104: on a built App, Build next lists same-data siblings; Build Now submits the App settings with no wizard; Build custom opens the wizard', async () => {
  const live = builtSpec();
  live.outputs.app_look = { ...live.outputs.app_look, accent: 'teal' };
  const { page, browser } = await mount(live);
  try {
    await page.locator('[data-next-step-row="N01-U02"]').waitFor({ timeout: 10000 });
    assert.equal(await page.locator('[data-next-step-row]').count(), 1, 'only the sibling on the same data');
    const now = page.locator('[data-build-now="N01-U02"]');
    assert.equal(await now.innerText(), 'Build Now');
    const cls = (el) => el.getAttribute('class');
    assert.match(await cls(now), /\bbg-primary-solid\b/, 'Build Now is highlighted');
    assert.doesNotMatch(await cls(page.locator('[data-build-custom="N01-U02"]')), /bg-primary-solid/);
    await now.click();
    await page.waitForFunction(() => window.__built.length === 1, null, { timeout: 10000 });
    const submit = await page.evaluate(() => window.__posts.find((p) => p.url.includes('/implement/submit')));
    assert.equal(submit.body.spec.use_case_id, 'N01-U02');
    assert.equal(submit.body.spec.outputs.app_look.accent, 'teal');
    assert.deepEqual(await page.evaluate(() => window.__custom), [], 'no wizard');
    await page.locator('[data-build-custom="N01-U02"]').click();
    assert.deepEqual(await page.evaluate(() => window.__custom), ['N01-U02']);
  } finally { await browser.close(); }
});
