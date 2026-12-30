import test from 'node:test';
import assert from 'node:assert/strict';
import { HARNESS_USE_CASE, OWNER } from './implementFixtures.js';
import { BUILD_IT, closeBrowser, goToStep, onStep, openUi, profileAt, startMvp, toSummary } from './uiSupport.mjs';
import { WIZARD_DRAFT_PREFIX } from '../../src/lib/wizardDraft.js';

test.after(closeBrowser);

const ME = { userName: OWNER, displayName: 'Owner' };
const COLUMNS = [{ column_name: 'order_id', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'status', data_type: 'STRING', ordinal_position: 2 }];
const VALUES = { status: ['gold', 'silver'] };
const PROFILE = {
  table: 'main.s.orders', records: 48210, applies: true, qualifies: true, reason: 'anomaly detection compares each record with its group', standalone: false,
  columns: [{ name: 'status', type: 'string', distinct: 2, smallest: 900, largest: 47310, nulls: 0, parent: null }],
  recommended: ['status'], time_column: 'order_date', recent: { days: 30, records: 3120 },
  suggested_groups: [{ value: 'gold', records: 18200, kind: 'biggest' }], group_column: 'status',
  first_run: { all: 48210, groups: 19612, recent: 3120, records: null }, default_scope: 'records', read_at: '2026-11-01T15:00:00Z',
};

const openFilters = async (page) => {
  const change = page.getByRole('button', { name: 'Change Table filters', exact: true });
  if (await change.count()) await change.click();
};
const block = (page, table) => page.locator(`[data-source-table="${table}"]`);
// REQ-670 (Amr, 2 Dec: "I did not ask for filter rows by column when I implement use cases"): the wizard has no row-filter control, so these
// tests seed the row filter into the saved draft (a filter from an older draft or the run scope) and check the code path behind it stays right.
const GOLD = [{ table: 'main.s.orders', column: 'status', op: 'in', values: ['gold'] }];
// A saved draft needs a real edit first (the wizard saves only after a touch), then a step change writes it.
const saveDraft = async (page) => {
  await goToStep(page, 'Where it lives');
  await page.locator('button', { hasText: 'One App per use case' }).first().click(); // a real choice marks the wizard touched; the step change saves the draft
  await goToStep(page, 'Data');
};
async function seedFilters(page, filters) {
  await saveDraft(page);
  await page.waitForFunction((prefix) => Object.keys(localStorage).some((k) => k.startsWith(prefix)), WIZARD_DRAFT_PREFIX);
  await page.evaluate(([prefix, list]) => {
    const key = Object.keys(localStorage).find((k) => k.startsWith(prefix));
    const draft = JSON.parse(localStorage.getItem(key));
    draft.spec.data.filters = list;
    localStorage.setItem(key, JSON.stringify(draft));
  }, [WIZARD_DRAFT_PREFIX, filters]);
  await page.reload();
  await onStep(page, 'Data');
}

function submittedSpec(made) {
  const inserts = made.sqlCalls.filter((c) => String(c.sql).includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec'));
  assert.equal(inserts.length, 1);
  return JSON.parse(inserts[0].parameters.find((p) => p.name === 'spec').value);
}

test('REQ-670: the data step lists the columns go/inspire reads for each source table and offers no row filter by column', async () => {
  const ui = await openUi('wizard&discovery=Deep', { columns: COLUMNS, valuesByColumn: VALUES, me: ME });
  const { page, pageErrors } = ui;
  try {
    await goToStep(page, 'Data');
    await openFilters(page);
    await block(page, 'main.s.orders').waitFor();
    assert.equal(await page.locator('[data-source-table]').count(), 2, 'one block per source table');
    for (const table of ['main.s.orders', 'main.s.returns']) {
      await block(page, table).getByText(/^Columns go\/inspire reads:/).waitFor();
      assert.equal(await block(page, table).getByLabel(`Filter rows of ${table} by column`).count(), 0, `REQ-670: no Filter rows by column on ${table}`);
    }
    assert.equal(await page.getByText('Filter rows by column').count(), 0, 'REQ-670: no "Filter rows by column" anywhere on the Data step');
    for (const label of ['Keep only these values', 'Leave out these values']) assert.equal(await page.getByText(label, { exact: true }).count(), 0, `REQ-670: no ${label} picker`);
    assert.equal(await page.getByRole('button', { name: 'Load values' }).count(), 0, 'REQ-670: no Load values button');
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('keeping one value counts that scope in review and submits the row filter with op in', async () => {
  const ui = await openUi('wizard&discovery=Deep', { columns: COLUMNS, valuesByColumn: VALUES, readinessByFilter: { gold: '120' }, me: ME });
  const { page, made, pageErrors } = ui;
  try {
    await goToStep(page, 'Data');
    await seedFilters(page, GOLD);
    await toSummary(page);
    await page.getByText('go/inspire found 120 rows to work with in main.s.orders.').waitFor();
    await startMvp(page);
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    assert.equal(made.jobs.length, 1);
    assert.deepEqual(submittedSpec(made).data.filters, [{ table: 'main.s.orders', column: 'status', op: 'in', values: ['gold'] }]);
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the First run sizes the scope from its own count, not the whole table', async () => {
  const calls = [];
  const ui = await openUi('wizard', { me: ME, columns: COLUMNS, valuesByColumn: VALUES, readinessByFilter: { gold: '120' } }, '', { init: profileAt(calls, PROFILE) });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await seedFilters(page, GOLD);
    await goToStep(page, 'First run');
    const everything = page.locator('[data-first-run-choice="all"]');
    await everything.waitFor();
    const text = await everything.innerText();
    assert.match(text, /\b120 records\b/, text);
    assert.doesNotMatch(text, /48,210/, 'the whole table count is not shown for the narrowed scope');
  } finally {
    await ui.close();
  }
});

test('a scope under the forecast minimum shows one plain warning on the data step, and a scope over it shows none', async () => {
  const ui = await openUi('wizard&discovery=Deep', { columns: COLUMNS, readinessRows: [{ row_count: '30' }], useCase: { ...HARNESS_USE_CASE, analytics_technique: 'Forecasting' }, me: ME });
  const { page, made, pageErrors } = ui;
  try {
    await goToStep(page, 'Data');
    await openFilters(page);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.locator('[data-too-few-rows]').waitFor();
    assert.equal(await page.locator('[data-too-few-rows]').innerText(), 'The data cannot meet the minimum the Forecasting technique of this use case needs: it has 30 rows, and at least 60 are needed. Build is blocked. To go on, use a source with more rows.');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await onStep(page, 'Data');
    await page.locator('[data-too-few-rows]').waitFor();
    made.state.readinessRows = [{ row_count: '61' }];
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    // The warning clears when the 61-row count lands. The Data step is labelled "Data & results", so a step-label wait matched nothing and returned at once.
    await page.locator('[data-too-few-rows]').waitFor({ state: 'detached' });
    assert.equal(await page.locator('[data-too-few-rows]').count(), 0);
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('a narrowed scope reads the row count of every Data group under the same scope, and the First run shows that scope', async () => {
  const calls = [];
  const grouped = { ...PROFILE, suggested_groups: [{ value: 'gold', records: 48210, kind: 'biggest', parts: [{ column: 'status', value: 'gold' }] }] };
  const ui = await openUi('wizard', { me: ME, columns: COLUMNS, valuesByColumn: VALUES, readinessByFilter: { gold: '120' }, groupCounts: [{ status: 'gold', records: '120' }] },
    '', { init: profileAt(calls, grouped) });
  const { page, made, pageErrors } = ui;
  try {
    await goToStep(page, 'Data');
    await seedFilters(page, GOLD);
    await goToStep(page, 'First run');
    await page.locator('[data-first-run-choice="all"]').waitFor();
    const groupCounts = made.sqlCalls.filter((c) => /GROUP BY `status`/.test(String(c.sql)));
    assert.equal(groupCounts.length, 1, 'one group-count read under the scope');
    assert.match(String(groupCounts[0].sql), /WHERE CAST\(`status` AS STRING\) IN/, 'the group counts carry the same filter as the readiness count');
    assert.match(await page.locator('[data-first-run-choice="all"]').innerText(), /\b120 records\b/);
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('a restored draft that opens First run on a narrowed scope counts that scope again and shows only that count', async () => {
  const calls = [];
  const ui = await openUi('wizard', { me: ME, columns: COLUMNS, valuesByColumn: VALUES, readinessByFilter: { gold: '120' } }, '', { init: profileAt(calls, PROFILE) });
  const { page, made, pageErrors } = ui;
  try {
    await goToStep(page, 'Data');
    await seedFilters(page, GOLD);
    await saveDraft(page); // a reloaded page saves only after a touch again
    await goToStep(page, 'First run');
    await page.locator('[data-first-run-choice="all"]').waitFor();
    const counted = () => made.sqlCalls.filter((c) => String(c.sql).startsWith('SELECT COUNT(*) AS row_count')).length;
    const before = counted();
    await page.reload();
    await onStep(page, 'First run');
    await page.waitForFunction(() => /\b120 records\b/.test(document.querySelector('[data-first-run-choice="all"]')?.textContent || ''), null, { timeout: 15000 });
    assert.ok(counted() > before, 'the restored First run counted its scope again');
    assert.doesNotMatch(await page.locator('[data-first-run-choice="all"]').innerText(), /48,210/, 'the whole table is not shown for the narrowed scope');
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('a row filter left on a table that is no longer a source is listed, and Remove these filters drops it and keeps the rest', async () => {
  const ui = await openUi('wizard&discovery=Deep', { columns: COLUMNS, valuesByColumn: VALUES, me: ME });
  const { page, pageErrors } = ui;
  try {
    await goToStep(page, 'Data');
    await seedFilters(page, GOLD);
    await page.waitForFunction((prefix) => Object.keys(localStorage).some((k) => k.startsWith(prefix)), WIZARD_DRAFT_PREFIX);
    await page.evaluate((prefix) => {
      const key = Object.keys(localStorage).find((k) => k.startsWith(prefix));
      const draft = JSON.parse(localStorage.getItem(key));
      draft.spec.data.filters.push({ table: 'main.s.gone', column: 'status', op: 'in', values: ['x'] });
      localStorage.setItem(key, JSON.stringify(draft));
    }, WIZARD_DRAFT_PREFIX);
    await page.reload();
    await onStep(page, 'Data');
    await openFilters(page);
    const orphan = page.locator('[data-filters-outside="main.s.gone"]');
    await orphan.waitFor();
    assert.match(await orphan.innerText(), /Row filters on main\.s\.gone, which is no longer a source table\./);
    await orphan.getByRole('button', { name: 'Remove these filters', exact: true }).click();
    await orphan.waitFor({ state: 'detached' });
    assert.equal(await page.locator('[data-filters-outside]').count(), 0);
    await block(page, 'main.s.orders').waitFor();
    const kept = await page.evaluate((prefix) => {
      const key = Object.keys(localStorage).find((k) => k.startsWith(prefix));
      return JSON.parse(localStorage.getItem(key)).spec.data.filters.map((f) => f.table);
    }, WIZARD_DRAFT_PREFIX);
    assert.deepEqual(kept, ['main.s.orders'], 'the filter on the source table stays');
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

// D-AMR-04 (C47-WALK-B1): the data spans 17 days, the use case needs 6 months of history, so Build is disabled and one sentence says why.
test('short history disables Build with one sentence naming the history needed and the history held', async () => {
  const ui = await openUi('wizard&discovery=Deep', { columns: COLUMNS, readinessRows: [{ row_count: '3333', history_first: '2026-05-01', history_last: '2026-05-17' }], me: ME });
  const { page, pageErrors } = ui;
  try {
    await goToStep(page, 'Data');
    await saveDraft(page);
    await page.waitForFunction((prefix) => Object.keys(localStorage).some((k) => k.startsWith(prefix)), WIZARD_DRAFT_PREFIX);
    await page.evaluate((prefix) => {
      const key = Object.keys(localStorage).find((k) => k.startsWith(prefix));
      const draft = JSON.parse(localStorage.getItem(key));
      draft.spec.data.column_roles = { ...draft.spec.data.column_roles, event_date: `${draft.spec.data.tables?.[Object.keys(draft.spec.data.tables || {})[0]] || 'main.s.orders'}.order_date` };
      draft.spec.config = { ...draft.spec.config, widgets: { ...draft.spec.config?.widgets, min_periods: '6', period_grain: 'month' } };
      localStorage.setItem(key, JSON.stringify(draft));
    }, WIZARD_DRAFT_PREFIX);
    await page.reload();
    await onStep(page, 'Data');
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.locator('[data-too-few-rows]').waitFor();
    assert.equal(await page.locator('[data-too-few-rows]').innerText(), 'This use case needs 6 months of history, the data has 17 days. Build is blocked. To go on, use a source with more history.');
    await toSummary(page);
    assert.equal(await page.getByRole('button', { name: BUILD_IT, exact: true }).isDisabled(), true, 'Build is disabled while the history is short');
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('REQ-100: the data step shows the column list and the row filters of every source table', async () => {
  const ui = await openUi('wizard&discovery=Deep', { columns: COLUMNS, valuesByColumn: VALUES, me: ME });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await openFilters(page);
    await block(page, 'main.s.orders').waitFor();
    for (const table of ['main.s.orders', 'main.s.returns']) {
      await block(page, table).getByText(/^Columns go\/inspire reads:/).waitFor();
      await block(page, table).getByText('Row filters: none, every row is read').waitFor();
    }
    await seedFilters(page, GOLD);
    await openFilters(page);
    await block(page, 'main.s.orders').getByText(/^Row filters: status .*gold/).waitFor();
    await block(page, 'main.s.returns').getByText('Row filters: none, every row is read').waitFor();
  } finally {
    await ui.close();
  }
});

test('REQ-100: a row filter on the second source shows on that source only, and every source still lists its columns', async () => {
  const ui = await openUi('wizard&discovery=Deep', { columns: COLUMNS, valuesByColumn: VALUES, me: ME });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await seedFilters(page, [{ table: 'main.s.returns', column: 'status', op: 'in', values: ['silver'] }]);
    await openFilters(page);
    await block(page, 'main.s.returns').waitFor();
    assert.equal(await page.locator('[data-source-table]').count(), 2, 'one block per source table');
    for (const table of ['main.s.orders', 'main.s.returns']) await block(page, table).getByText(/^Columns go\/inspire reads:/).waitFor();
    await block(page, 'main.s.returns').getByText(/^Row filters: status .*silver/).waitFor();
    await block(page, 'main.s.orders').getByText('Row filters: none, every row is read').waitFor();
  } finally {
    await ui.close();
  }
});
