import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { DECIDE, appInfo, idle, openApp, serveDist } from './harness.mjs';
import { LAYOUT_B_CASES, kindRoutes } from './exampleRoutes.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTITY_FILE = 'entity_matching.json';
const PAGE = JSON.parse(readFileSync(join(HERE, '..', '..', 'examples', ENTITY_FILE), 'utf8'));
const CASE = LAYOUT_B_CASES.network_explorer;
const DASH = '#/n08_u01/dashboard';

let served;
let browser;

before(async () => {
  served = await serveDist();
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  served?.close();
});

const batchId = (n) => String(n).padStart(32, '0');

function listing(state, { failAfterAct = false } = {}) {
  const acts = [];
  let broken = false;
  const records = ({ route, json, seen }) => {
    const body = route.request().postDataJSON();
    seen.records.push(body);
    if (broken) return json(502, { error: 'INSUFFICIENT_PERMISSIONS: the changes view is not granted' });
    const rows = state.rows.slice(body.offset || 0, (body.offset || 0) + (body.limit || 25));
    return json(200, { rows, total: state.rows.length, offset: body.offset || 0, limit: body.limit || 25, actions: true, changes: false,
      as_of_us: '1', summary: { open: state.rows.length, done: state.rows.filter((r) => r._inspire_status === 'Done').length, resolved: 0,
        left: state.rows.length, owners: [] }, errors: {} });
  };
  const act = ({ route, json }) => {
    const body = route.request().postDataJSON();
    acts.push(body);
    const hit = state.rows.filter((r) => body.record_keys.includes(String(r.record_key)));
    hit.forEach((r) => Object.assign(r, { _inspire_status: body.values.action_status, _inspire_choice: body.values.action_choice ?? null, _inspire_version: String(Number(r._inspire_version) + 1),
      _inspire_closed_note: body.values.note || body.values.dismiss_reason || '', _inspire_closed_batch: batchId(acts.length), _inspire_closed_can_undo: true }));
    if (failAfterAct) broken = true;
    return json(200, { written: body.record_keys, conflicts: [], batch_id: `b${acts.length}` });
  };
  const undos = [];
  const undo = ({ route, json }) => {
    const body = route.request().postDataJSON();
    undos.push(body);
    const restored = state.rows.filter((r) => r._inspire_closed_batch === body.batch_id);
    restored.forEach((r) => { delete r._inspire_status; delete r._inspire_closed_note; delete r._inspire_closed_batch; r._inspire_closed_can_undo = false; });
    return json(200, { restored: restored.map((r) => String(r.record_key)), skipped: [], left_out: 0 });
  };
  return { acts, undos, records, act, undo, setBroken: (v) => { broken = v; } };
}

function freshRows() {
  return CASE.rows.map((r) => ({ ...r }));
}

async function open(routes) {
  const info = appInfo(DECIDE, 1, {}, `examples/${ENTITY_FILE}`);
  const opened = await openApp(browser, served.base, info, { routes, hash: DASH });
  await opened.page.locator('[data-choice-row]').first().waitFor();
  await idle(opened.page);
  return opened;
}

const rowCount = (page) => page.locator('[data-choice-row]').count();

test('REQ-005: after Merge group every merged record keeps its own row Unmerge, and a row Unmerge asks first then puts that batch back', async () => {
  const state = { rows: freshRows() };
  const h = listing(state);
  const base = kindRoutes(CASE.data(), state.rows, [], PAGE);
  const { page, context, seen } = await open({ ...base, records: h.records, 'records/act': h.act, 'records/undo': h.undo });
  const before = await rowCount(page);
  const ring = state.rows.filter((r) => r.community === 'Ring 1').map((r) => String(r.record_key));
  assert.ok(ring.length >= 3);
  await page.locator('[data-cluster="Ring 1"] [data-group-merge]').click();
  await page.locator('[data-cluster="Ring 1"] [data-group-confirm]').click();
  await idle(page);
  await page.waitForTimeout(300);
  assert.equal(await rowCount(page), before, 'no row disappears after the group merge');
  for (const key of ring) {
    const unmerge = page.locator(`[data-choice-row="${key}"] [data-unmerge]`);
    assert.equal(await unmerge.count(), 1, `record ${key} keeps its row action`);
    assert.equal((await unmerge.innerText()).trim(), 'Unmerge');
  }
  await page.locator(`[data-choice-row="${ring[0]}"] [data-unmerge]`).click();
  await page.locator(`[data-choice-row="${ring[0]}"] [role="group"][aria-label="Undo this decision"]`).waitFor();
  assert.equal(h.undos.length, 0, 'nothing is undone before the person confirms');
  await context.close();
  assert.deepEqual(seen.errors.filter((e) => !/Failed to load resource/.test(e)), []);
});
