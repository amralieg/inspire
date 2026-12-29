import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (rel) => fs.readFileSync(path.join(src, rel), 'utf8');
const PAGES = ['ChoosePage', 'ConfigPage', 'GenerateDataPage', 'ImplementPage', 'LaunchPage', 'MonitorPage', 'ResultsPage', 'SetupWizard'];
const RAW_PALETTE = /\b(bg|text|border|ring|from|to|via)-(red|blue|green|gray|slate|zinc|amber|yellow|orange|purple|indigo|emerald|rose|pink|teal|cyan|sky|violet|lime|stone|neutral)-\d{2,3}\b/;

const WORDS = (code) => (code.match(/>\s*([A-Za-z][^<>{}]*?)\s*</g) || []).reduce((n, t) => n + t.replace(/[<>]/g, '').trim().split(/\s+/).length, 0);

test('one theme: every page and shared component paints from theme tokens, no raw palette or hex (REQ-510)', () => {
  const files = [...PAGES.map((p) => `pages/${p}.jsx`), 'pages/ImplementWizard.jsx', 'pages/RunPage.jsx', 'pages/RunsPage.jsx', 'pages/BareBuildPage.jsx',
    ...fs.readdirSync(path.join(src, 'components')).flatMap((d) => (fs.statSync(path.join(src, 'components', d)).isDirectory()
      ? fs.readdirSync(path.join(src, 'components', d)).filter((f) => f.endsWith('.jsx')).map((f) => `components/${d}/${f}`) : []))];
  const bad = files.filter((f) => { const c = read(f); return RAW_PALETTE.test(c) || /#[0-9a-fA-F]{6}\b/.test(c); });
  assert.deepEqual(bad, [], 'raw colours bypass the one theme');
});

test('transitions: the route view animates in and out, and every main page has transitions on its controls (REQ-510)', () => {
  const app = read('App.jsx');
  assert.match(app, /<main className=\{transitioning \? ROUTE_EXIT : ROUTE_ENTER\} data-route-view=\{page\} key=\{page\}>/);
  assert.match(app, /import \{ ROUTE_ENTER, ROUTE_EXIT \} from '\.\/theme'/);
  assert.match(read('theme.js'), /export const ROUTE_ENTER = /);
  assert.match(read('theme.js'), /export const ROUTE_EXIT = /);
  for (const p of PAGES) assert.match(read(`pages/${p}.jsx`), /\btransition/, `${p} has no transition`);
});

const KEPT = {
  ChoosePage: ['Search runs and use cases'],
  LaunchPage: ['Add your own business priority', 'Business Domains', 'Business Name', 'Business Priorities', 'Business profile'],
  ResultsPage: ['Start New Discovery', 'Clear the MVP filter', 'Clear the Value filter', 'Databricks AI instruction'],
  MonitorPage: ['Run progress'],
  ImplementPage: ['Cancel', 'Assets', 'Build summary', 'Databricks AI notebooks'],
};

test('no function lost: the controls and regions the pages offered stay on their page (REQ-510)', () => {
  for (const [page, labels] of Object.entries(KEPT)) {
    const code = read(`pages/${page}.jsx`);
    for (const l of labels) assert.ok(code.includes(l), `${page} lost "${l}"`);
  }
});

test('fewer words: no main page grows its visible text past the declutter ceiling (REQ-510)', () => {
  const counts = Object.fromEntries(PAGES.map((p) => [p, WORDS(read(`pages/${p}.jsx`))]));
  const CEILING = { ChoosePage: 72, ConfigPage: 39, GenerateDataPage: 35, ImplementPage: 345, LaunchPage: 328, MonitorPage: 52, ResultsPage: 119, SetupWizard: 106 };
  for (const p of PAGES) assert.ok(counts[p] <= CEILING[p], `${p} has ${counts[p]} words, ceiling ${CEILING[p]}`);
});
