import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, rm } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build } from 'vite';
import { CURRENT, DECIDE, FIELDS, ROWS, TABLE, appInfo, openApp, pageData, serveDist } from './harness.mjs';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const PLANT = join(WEB, 'test', '_req223dist');
const CALL = 'undoRecords({ page: pageId, batch_id: batch })';
const BATCH = 'b'.repeat(32);
const CLOSED = { _inspire_choice: 'merge', _inspire_status: 'Done', _inspire_closed_by: 'sam.roe@example.com', _inspire_closed_at: '2026-11-10T09:00:00Z',
  _inspire_closed_batch: BATCH, _inspire_closed_can_undo: true };
const UNDO_OUT = { restored: 1, skipped: 0, skipped_sample: [], left_out: 0, batch_id: 'c'.repeat(32), undoes: BATCH };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

let real;
let planted;
let browser;
let plantedCalls = 0;

function serveDir(dir) {
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0].split('#')[0];
    try {
      const body = await readFile(join(dir, path === '/' ? 'index.html' : path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'text/html' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('missing');
    }
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r({ base: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() })));
}

before(async () => {
  real = await serveDist();
  await build({ root: WEB, configFile: join(WEB, 'vite.config.js'), logLevel: 'silent', build: { outDir: PLANT, emptyOutDir: true },
    plugins: [{ name: 'req223-plant', enforce: 'pre', transform(code, id) {
      if (!id.endsWith('/src/Work.jsx') || !code.includes(CALL)) return null;
      plantedCalls += 1;
      return code.replace(CALL, 'Promise.resolve(null)');
    } }] });
  planted = await serveDir(PLANT);
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  real?.close();
  planted?.close();
  await rm(PLANT, { recursive: true, force: true });
});

async function unmergeInPanel(base) {
  const records = ({ route, json, seen }) => {
    const body = route.request().postDataJSON();
    seen.records.push(body);
    const all = pageData(body.filters).records.rows.map((r, i) => (i === 0 ? { ...r, ...CLOSED } : r));
    const offset = body.offset || 0;
    return json(200, { rows: all.slice(offset, offset + (body.limit || 25)), total: all.length, offset, limit: body.limit || 25,
      actions: true, changes: false, summary: null, errors: {} });
  };
  const history = ({ json }) => json(200, { record_key: ROWS[0].record_key, fields: FIELDS, versions: [CURRENT],
    current: { ...CURRENT, ...CLOSED, action_status: 'Done', record_key: ROWS[0].record_key }, deleted: false, truncated: false });
  const undo = ({ route, json, seen }) => { seen.undo = route.request().postDataJSON(); return json(200, UNDO_OUT); };
  const { page, context, seen } = await openApp(browser, base, appInfo({ ...DECIDE }, 1, { ...TABLE }, 'examples/entity_matching.json'),
    { routes: { records, 'records/history': history, 'records/undo': undo } });
  try {
    await page.locator('.card--table tbody tr .cell-t').first().waitFor({ timeout: 20000 });
    await page.locator('.cell-t').first().click();
    const trigger = page.locator('dialog[open] footer [data-undo-close]');
    await trigger.waitFor({ timeout: 15000 });
    const word = (await trigger.innerText()).trim();
    await trigger.click();
    await page.locator('.undo-ask').getByRole('button', { name: word, exact: true }).click();
    const loads = seen.records.length;
    await page.waitForTimeout(1500);
    return { word, undo: seen.undo, reloaded: seen.records.length > loads };
  } finally {
    await context.close();
  }
}

test('REQ-223 must-keep: Unmerge in the record panel sends records/undo for the merge batch and reloads the list', async () => {
  const got = await unmergeInPanel(real.base);
  assert.equal(got.word, 'Unmerge');
  assert.equal(got.undo?.batch_id, BATCH, 'confirming Unmerge must undo the merge batch');
  assert.equal(got.reloaded, true, 'the Work list reloads after Unmerge');
});

test('REQ-223 must-fail: a build whose undo changes nothing is caught', async () => {
  assert.equal(plantedCalls, 1, 'the planted build replaced the one undo call');
  const got = await unmergeInPanel(planted.base);
  assert.equal(got.undo, undefined);
  assert.equal(got.reloaded, false);
});
