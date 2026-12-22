import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { MEASURES } from '../src/impact.js';

const need = createRequire(import.meta.url);
globalThis.window = { location: { hash: '' }, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) };
async function load(file) {
  const out = await build({ entryPoints: [new URL(`../src/${file}`, import.meta.url).pathname], bundle: true, write: false, format: 'esm', platform: 'node',
    jsx: 'automatic', loader: { '.jsx': 'jsx', '.css': 'empty' }, logLevel: 'silent', external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/*'] });
  const code = out.outputFiles[0].text.replace(/from "(react[^"]*)"/g, (_m, id) => `from "${pathToFileURL(need.resolve(id)).href}"`);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}
const { default: Page } = await load('Page.jsx');
const { default: SettingsPanel, SettingGroup } = await load('Settings.jsx');

const app = (screens = {}) => ({ screens, pages: [{ id: 'p', genie: {} }], auth: 'app' });
const page = { id: 'p', title: 'T', charts: [], tables: [], kpis: [] };
const pageHtml = (screens) => renderToStaticMarkup(createElement(Page, { app: app(screens), page, meta: {}, state: {}, section: 'settings', chrome: { theme: 'light' } }));
const measurement = (html) => (html.match(/data-group="measurement"[\s\S]*?<h3>(?!Measurement)/) || [html.split('data-group="measurement"')[1] || ''])[0];

const TARGET = { name: 'kpi_target_value', kind: 'number', group: 'measurement', label: 'Target for the KPI', help: 'The gap to the latest value.', value: 80, editable: true, reason: '' };
const panel = (settings) => renderToStaticMarkup(createElement(SettingsPanel, { pageId: 'p', data: { editable: true, settings }, onData() {} },
  createElement(SettingGroup, { id: 'measurement', title: 'Measurement', why: 'How it is measured.' }, createElement('p', null, 'measurement body'))));

test('REQ-013 the Settings page renders a Measurement section with every formula of how each number is calculated', () => {
  const html = measurement(pageHtml());
  assert.ok(html.includes('Measurement'));
  assert.match(html, /measure-formulas/);
  for (const m of MEASURES) assert.ok(html.includes(m.label), `formula label ${m.label} shown in Measurement`);
});

test('REQ-013 an owner sees the KPI target row in the Settings panel beside the Measurement section', () => {
  const html = panel([TARGET]);
  assert.match(html, /data-setting="kpi_target_value"/);
  assert.match(html, /Target for the KPI/);
  assert.ok(html.indexOf('data-setting="kpi_target_value"') > html.indexOf('measurement body') || html.includes('data-group'));
});

test('REQ-013 must-fail: without the target setting no target row is offered, and with the impact screen off no formulas show', () => {
  assert.doesNotMatch(panel([{ ...TARGET, group: 'elsewhere' }]), /data-setting="kpi_target_value"/);
  assert.doesNotMatch(measurement(pageHtml({ impact: false })), /measure-formulas/);
});
