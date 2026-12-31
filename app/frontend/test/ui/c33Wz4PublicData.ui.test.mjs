// c33_wz4 (REQ-773/774): the Public data sources card and the Marketplace read form, rendered on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'wz4-'));
let n = 0;
async function load(file, name) {
  const outfile = path.join(dir, `b${(n += 1)}.cjs`);
  try {
    await build({
      stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { ${name} } from '${file}';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
      bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
    });
  } catch (err) {
    assert.fail(`${file} could not be built: ${String(err.message).split('\n').slice(0, 2).join(' ')}`);
  }
  const b = createRequire(import.meta.url)(outfile);
  return (props) => b.renderToStaticMarkup(b.createElement(b[name], props));
}
const FILE = './src/components/value/StepMacro.jsx';
const SOURCES = [
  { id: 'marketplace', name: 'Databricks Marketplace', licence: 'Per share terms' },
  { id: 'worldbank', name: 'World Bank', licence: 'CC BY 4.0' },
  { id: 'imf', name: 'IMF', licence: 'IMF terms' },
  { id: 'oecd', name: 'OECD', licence: 'OECD terms' },
  { id: 'eurostat', name: 'Eurostat', licence: 'CC BY 4.0' },
  { id: 'undata', name: 'UN Data', licence: 'UN terms' },
];
const LOADED = [{ source: 'worldbank', indicator: 'NY.GDP.MKTP.KD.ZG', country: 'USA', fetched_at: '2026-12-01T00:00:00Z' }];

test('WZ4-F the card lists each source with its status, the loaded series and the Delta table', async () => {
  const html = (await load(FILE, 'PublicDataSources'))({ sources: SOURCES, loaded: LOADED, table: 'c.s.__inspire_macro_series', listings: [] });
  assert.equal((html.match(/data-macro-source-row=/g) || []).length, 6);
  assert.match(html, /data-macro-source-row="worldbank"[^>]*data-source-status="loaded"/);
  assert.match(html, /data-macro-source-row="oecd"[^>]*data-source-status="available"/);
  assert.ok(html.includes('NY.GDP.MKTP.KD.ZG · USA'));
  assert.ok(html.includes('c.s.__inspire_macro_series') && html.includes('stores each one in your Delta table'));
  assert.ok(html.includes('CC BY 4.0') && html.includes('Public data sources'));
});

test('WZ4-G Marketplace: Request Access link for a listing not installed, a read form for an installed one', async () => {
  const card = await load(FILE, 'PublicDataSources');
  const listings = [{ id: 'l0', name: 'Retail index', state: 'available', url: 'https://example.com/l0' }, { id: 'l1', name: 'Consumer spending', state: 'installed', catalog: 'mkt_cat' }];
  const html = card({ sources: SOURCES, loaded: [], listings, onRead: () => {} });
  assert.match(html, /data-marketplace-listing="l0"[\s\S]*href="https:\/\/example.com\/l0"[^>]*>Request Access/);
  assert.ok(html.includes('data-marketplace-read="l1"'));
  for (const f of ['table', 'period_column', 'value_column', 'country_column', 'country']) assert.ok(html.includes(`data-marketplace-field="${f}"`), f);
  assert.match(html, /data-marketplace-field="table"[^>]*value="mkt_cat\."/);
  assert.ok(html.includes('Read the shared table'));
  assert.ok(!html.includes('Not set up yet'));
  const read = (await load(FILE, 'MarketplaceRead'))({ listing: listings[1], onRead: () => {} });
  assert.ok(read.includes('data-marketplace-read="l1"'));
});

test('WZ4-I the old stub text is gone from the source', () => {
  assert.doesNotMatch(readFileSync(path.join(root, 'src/components/value/StepMacro.jsx'), 'utf8'), /Not set up yet: an admin names its table/);
});

test('C47-CUJ-C-F05 Marketplace source says plainly when no listing fits, and not when one does', async () => {
  const Pick = await load(FILE, 'MarketplacePick');
  assert.match(Pick({ listings: [], get: () => {}, warehouseId: 'w', onPick: () => {} }), /data-marketplace-none[^>]*>No Marketplace listing fits/);
  assert.ok(!Pick({ listings: [{ id: 'l0', state: 'request_access', url: 'https://example.com/l0' }], get: () => {}, warehouseId: 'w', onPick: () => {} }).includes('data-marketplace-none'));
});

test('WZ4-H the Public data sources card is reachable on the market step (REQ-774)', async () => {
  const step = await load(FILE, 'default');
  const noop = () => {};
  const base = { onPlan: noop, onPage: noop, get: () => new Promise(() => {}), post: noop, warehouseId: 'w', page: 'macro:offer' };
  const none = step({ ...base, plan: { economic_factors: [] } });
  assert.match(none, /data-wizard-page="macro:sources"/);
  assert.ok(none.includes('Public data sources'));
  const some = step({ ...base, plan: { economic_factors: [{ id: 'f1', label: 'Price index' }] } });
  assert.match(some, /data-wizard-page="macro:offer"/);
  assert.ok(some.includes('Where does the data come from?'));
  assert.ok(some.includes('Compare with the wider economy?') && some.includes('Use data your company already shares?') && some.includes('What this does:'), 'REQ-1554: plain questions with what-this-does');
  assert.equal((some.match(/>Skip</g) || []).length, 2, 'REQ-1554: a clear Skip under each question');
});
