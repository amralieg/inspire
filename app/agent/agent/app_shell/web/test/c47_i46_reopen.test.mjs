import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, ROWS, TABLE, appInfo, openApp, serveDist } from './harness.mjs';

// REQ-285 / REQ-057: a status-only bulk Resolve (values {action_status:'Done'}, no choice) closes a row that no merge touched, so its
// row offers Reopen and never the kind's Unmerge; a closed row that carries the Merge choice keeps Unmerge.
let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const BATCH = 'b'.repeat(32);
const CLOSED = { _inspire_status: 'Done', _inspire_closed_by: 'sam.roe@example.com', _inspire_closed_at: '2026-11-10T09:00:00Z',
  _inspire_closed_batch: BATCH, _inspire_closed_can_undo: true };

async function openWork(closed) {
  const records = ({ route, json, seen }) => {
    const body = route.request().postDataJSON();
    seen.records.push(body);
    const all = ROWS.map((r, i) => (i === 0 ? { ...r, ...closed } : r));
    return json(200, { rows: all, total: all.length, offset: 0, limit: body.limit || 25, actions: true, changes: false, summary: null, errors: {} });
  };
  return openApp(browser, served.base, appInfo({ ...DECIDE }, 1, { ...TABLE }, 'examples/entity_matching.json'), { routes: { records } });
}

test('REQ-285: a status-only bulk-closed row on Work says Reopen, not Unmerge', async () => {
  const { page, context } = await openWork(CLOSED);
  try {
    const first = page.locator('.card--table tbody tr').first();
    await first.locator('[data-row-undo]').waitFor({ timeout: 20000 });
    assert.equal((await first.locator('[data-row-undo]').innerText()).trim(), 'Reopen');
    assert.equal(await first.getByText('Unmerge', { exact: true }).count(), 0);
  } finally { await context.close(); }
});

test('REQ-057: a status-only bulk-closed row on Work offers exactly one Reopen', async () => {
  const { page, context } = await openWork(CLOSED);
  try {
    const first = page.locator('.card--table tbody tr').first();
    await first.locator('[data-row-undo]').waitFor({ timeout: 20000 });
    assert.equal(await first.getByRole('button', { name: 'Reopen', exact: true }).count(), 1);
  } finally { await context.close(); }
});

test('REQ-285: a closed row that carries the Merge choice keeps Unmerge beside Reopen', async () => {
  const { page, context } = await openWork({ ...CLOSED, _inspire_choice: 'merge' });
  try {
    const first = page.locator('.card--table tbody tr').first();
    await first.locator('[data-row-undo]').waitFor({ timeout: 20000 });
    assert.equal((await first.locator('[data-row-undo]').innerText()).trim(), 'Unmerge');
    assert.equal(await first.locator('[data-row-reopen]').count(), 1);
  } finally { await context.close(); }
});
