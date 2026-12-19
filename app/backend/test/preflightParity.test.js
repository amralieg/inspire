const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const OUT = 'result_table=main.inspire.churn_out';
const SOURCE = 'main.s.orders';
const PERSON = 'person-tok';

async function preflight(overrides, seen) {
  const { app, state } = makeApp(overrides);
  if (seen) seen.state = state;
  const srv = await listen(app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}`);
    return { status: resp.status, data: await resp.json() };
  } finally {
    await srv.close();
  }
}

const baseOverrides = (extra) => ({
  useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE },
  tokenKind: 'app',
  ...extra,
});

test('preflight refuses a source whose ABAC policies the App cannot read, even with no person sign-in (must fail before the fix)', async () => {
  const got = await preflight(baseOverrides({ abacUnreadable: true }));
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.checks.sources.ok, false, 'the build reads the policies, so the preflight must refuse');
  assert.match(got.data.checks.sources.detail, /cannot read/);
  assert.equal(got.data.ok, false);
});

test('preflight offers the READ METADATA grant for a source the App cannot read the policies of, when the person can (must fail before the fix)', async () => {
  const got = await preflight(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] },
    appMe: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    workspace: ({ token, path }) => (token !== PERSON && /^\/api\/2\.1\/unity-catalog\/policies\/table\//.test(path)
      ? [{ error_code: 'PERMISSION_DENIED', message: 'User does not have READ METADATA on Table' }, 403] : undefined) }));
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.checks.sources.ok, false);
  const offer = got.data.app_unreadable;
  assert.ok(offer, 'the preflight returns the grant offer the wizard shows');
  assert.equal(offer.can_grant, true, 'the person can grant it, so the offer carries the grants');
  assert.ok(offer.grants.some((g) => /^GRANT READ METADATA ON TABLE `main`\.`s`\.`orders` TO `app-sp-2`$/.test(g)),
    `READ METADATA is among the grants: ${JSON.stringify(offer.grants)}`);
});

test('a source the App cannot read the metadata of is refused before the build in two plain sentences, with the App grant action (REQ-037 negative, must fail before the fix)', async () => {
  const got = await preflight(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] },
    appMe: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    probeErrors: { '`main`.`s`.`orders`': "[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have USE SCHEMA on Schema 'main.s'." },
    workspace: ({ token, path }) => (token !== PERSON && /^\/api\/2\.1\/unity-catalog\/policies\/table\//.test(path)
      ? [{ error_code: 'PERMISSION_DENIED', message: 'User does not have READ METADATA on Table' }, 403] : undefined) }));
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.ok, false, 'the build stops before it starts');
  const detail = got.data.checks.sources.detail;
  assert.match(detail, /^The App cannot read the access policies of the source table, so go\/inspire cannot tell whether the results keep them\. The build cannot read a source table: /, detail);
  assert.doesNotMatch(detail, /\. the build /, 'the second sentence starts with a capital, never a fragment');
  // REQ-131, REQ-260: the sentence names no GRANT; the App grant action is the check's Permission Required entry (must-keep)
  assert.doesNotMatch(detail, /GRANT /, 'no GRANT in the detail (must-exclude)');
  assert.deepEqual([...got.data.checks.sources.permission.statements].sort(), [
    'GRANT READ METADATA ON TABLE `main`.`s`.`orders` TO `app-sp-2`', 'GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp-2`',
    'GRANT USE SCHEMA ON SCHEMA `main`.`s` TO `app-sp-2`'],
  'the dialog payload asks at table level (SEC-01 W3)');
});

test('preflight passes when the App reads the table and its policies (must-exclude control)', async () => {
  const got = await preflight(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] } }));
  assert.equal(got.data.checks.sources.ok, true);
  assert.equal(got.data.app_unreadable ?? null, null);
});

test('preflight refuses a primary source the App cannot SELECT, the same refusal the build gives (must fail before the fix)', async () => {
  const denied = "[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table 'main.s.orders'.";
  const got = await preflight(baseOverrides({ probeErrors: { '`main`.`s`.`orders`': denied } }));
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.checks.sources.ok, false, 'the build refuses a missing or unreadable primary table, so the preflight does too');
  // REQ-418: a table the App cannot SELECT is a grant offer, not a missing table; the sentence names no id (catalogAccess.test.js),
  // the table is named in the offer and the Permission Required entry.
  assert.doesNotMatch(got.data.checks.sources.detail, /main\.s\.orders/);
  assert.deepEqual(got.data.app_unreadable.tables, [SOURCE]);
  assert.ok(got.data.checks.sources.permission.statements.some((g) => g.includes('`main`.`s`')), JSON.stringify(got.data.checks.sources.permission));
});

test('a built-in sample the App cannot read but the person can is copied by the build: no refusal, no copy SQL for the person (REQ-669 supersedes REQ-038)', async () => {
  const SAMPLE = 'samples.bakehouse.sales_transactions';
  const denied = `[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table '${SAMPLE}'.`;
  const useCase = { id: 'N01-U01', use_case: 'Assess sales', primary_table: SAMPLE, tables_involved: SAMPLE };
  const got = await preflight({
    useCase, tokenKind: 'app', forwardedToken: PERSON,
    statements: { '`samples`.`bakehouse`.`sales_transactions` LIMIT 0': (_sql, _p, token) => {
      if (token !== PERSON) throw new Error(denied);
      return { rows: [] };
    } },
  });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.checks.sources.ok, true, got.data.checks.sources.detail);
  assert.equal(got.data.app_unreadable ?? null, null, JSON.stringify(got.data.app_unreadable));
  assert.deepEqual(got.data.sample_copies, { tables: [SAMPLE], schema: 'main.inspire' });
  assert.doesNotMatch(JSON.stringify(got.data), /copy with the SQL shown|cannot be shared with a build/);
  const neither = await preflight({ useCase, tokenKind: 'app', forwardedToken: PERSON, sqlErrors: { '`samples`.`bakehouse`': denied } });
  assert.equal(neither.data.checks.sources.ok, false, 'a sample nobody can read is still refused');
  assert.deepEqual(neither.data.app_unreadable.builtin, [SAMPLE]);
  // REQ-038: no grant button that cannot work: nobody can grant on the samples catalog, so no grant statements and no Permission Required entry.
  assert.deepEqual(neither.data.app_unreadable.grants, []);
  assert.equal(neither.data.app_unreadable.can_grant, false);
  assert.equal(neither.data.checks.sources.permission ?? null, null, JSON.stringify(neither.data.checks.sources.permission));
  assert.doesNotMatch(neither.data.app_unreadable.text, /copy with the SQL shown|pick your copy/);
});

// REQ-669 (Amr, 2 Dec: ">>The sample tables cannot be shared with a build. Copy them into a schema you own<< WHY, I CAN READ SAMPLES"):
// the App reads a built-in sample in place (its SELECT probe passes). Databricks owns the samples catalog, so no one can grant READ METADATA
// on it and no row filter or column mask can be set on it: a refused policy read there is no reason to stop the build or demand a copy.
test('REQ-669: a built-in sample the App can read builds in place, with no copy step, even when its policy read is refused (must fail before the fix)', async () => {
  const SAMPLE = 'samples.bakehouse.sales_transactions';
  const got = await preflight({
    useCase: { id: 'N01-U01', use_case: 'Assess sales', primary_table: SAMPLE, tables_involved: SAMPLE },
    tokenKind: 'app', forwardedToken: PERSON,
    workspace: ({ path }) => (/^\/api\/2\.1\/unity-catalog\/policies\/table\/samples\./.test(path)
      ? [{ error_code: 'PERMISSION_DENIED', message: 'User does not have READ METADATA on Table' }, 403] : undefined),
  });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.checks.sources.ok, true, `REQ-669: the build demands a copy of a readable sample: ${got.data.checks.sources.detail}`);
  assert.equal(got.data.app_unreadable ?? null, null, JSON.stringify(got.data.app_unreadable));
  assert.doesNotMatch(JSON.stringify(got.data), /copy with the SQL shown|cannot be shared with a build/);
});

// REQ-418 (D-SL-10B): builds run as the App's service principal, so the person's own policy read no longer decides the preflight.
// This replaced the REQ-037 person-parity test, which pinned the person-token policy read REQ-418 removed.
test('a person who cannot read a source policies does not stop the build, and the preflight never reads the policies with the person token (REQ-418, must-exclude)', async () => {
  const personPolicyReads = [];
  const got = await preflight({
    useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE },
    tokenKind: 'app', forwardedToken: PERSON, me: { userName: 'amr@x', displayName: 'Amr' },
    workspace: ({ token, path }) => {
      if (token !== PERSON || !/^\/api\/2\.1\/unity-catalog\/policies\/table\//.test(path)) return undefined;
      personPolicyReads.push(path);
      return [{ error_code: 'PERMISSION_DENIED', message: 'User does not have READ METADATA on Table' }, 403];
    },
  });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.checks.sources.ok, true, got.data.checks.sources.detail);
  assert.equal(got.data.app_unreadable ?? null, null);
  assert.deepEqual(personPolicyReads, [], 'the policies are read with the App token only');
});

test('the App-side refusal for an unreadable policy opens with the same sentence the build uses for the App principal (REQ-037 parity, must fail before the fix)', async () => {
  const got = await preflight(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] },
    appMe: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    workspace: ({ token, path }) => (token !== PERSON && /^\/api\/2\.1\/unity-catalog\/policies\/table\//.test(path)
      ? [{ error_code: 'PERMISSION_DENIED', message: 'User does not have READ METADATA on Table' }, 403] : undefined) }));
  assert.equal(got.data.app_unreadable.text.startsWith("The App cannot read the access policies of the source table, so go/inspire cannot tell whether the results keep them. "), true, got.data.app_unreadable.text);
});

// RC2-W5-02: for built-in samples the one instruction is the copy SQL, so the verdict never tells the person to ask a workspace admin.
test('the built-in samples verdict names no admin ask beside the copy SQL', () => {
  assert.doesNotMatch(require('../lib/inspireImplement').builtInSampleMessage(['samples.bakehouse.sales_transactions']), /workspace admin/);
});

// REQ-1260: the catalog scope read (one more SQL on the cold path) only decorates an unreadable-source offer, so a preflight whose sources are all readable never runs it.
test('REQ-1260: a preflight whose sources all read ok does not read the session for the catalog scope (must fail before the fix)', async () => {
  const seen = {};
  const got = await preflight(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] } }), seen);
  assert.equal(got.data.checks.sources.ok, true);
  assert.equal(seen.state.sessionReads || 0, 0, 'no session read on the clean source check');
});

test('REQ-1260: an unreadable source still reads the session for the whole-catalog scope of the offer (must-keep)', async () => {
  const seen = {};
  const got = await preflight(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] },
    appMe: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    probeErrors: { '`main`.`s`.`orders`': "[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have USE SCHEMA on Schema 'main.s'." } }), seen);
  assert.equal(got.data.checks.sources.ok, false);
  assert.ok((seen.state.sessionReads || 0) >= 1, 'the offer reads the scope');
});

// REQ-1260: the source check needs only the use case and the build history, so it starts when those two answer and runs beside the output check, not after it.
test('REQ-1260: the source check runs beside the output check, so the cold preflight is not their sum (must fail before the fix)', async () => {
  const LATENCY = 300;
  const waves = async (extra) => {
    const { app, state } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, ...extra }));
    const srv = await listen(app);
    try {
      const started = Date.now();
      const resp = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}`);
      const data = await resp.json();
      return { data, elapsed: Date.now() - started, state };
    } finally {
      await srv.close();
    }
  };
  const slow = await waves({ sqlLatencyMs: LATENCY });
  assert.equal(slow.data.checks.sources.ok, true, slow.data.checks.sources.detail);
  const fast = await waves({});
  assert.deepEqual(slow.data.checks, fast.data.checks, 'the latency changes no verdict');
  // Output check (wave 1) and use case + history reads (wave 1) overlap; the source check (wave 2) follows only the reads. Three waves of SQL is the sequential cost.
  assert.ok(slow.elapsed < 2.5 * LATENCY, `the cold preflight took ${slow.elapsed} ms at ${LATENCY} ms per statement; it must stay under ${2.5 * LATENCY} ms`);
});

// REQ-1260: the builder identity and capability reads need nothing from the other checks, so they start with the first wave instead of after the source check.
test('REQ-1260: the builder identity and capability reads run beside the first wave, not after the source check (must fail before the fix)', async () => {
  const LATENCY = 300;
  const waves = async (extra) => {
    const { app } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, ...extra }));
    const srv = await listen(app);
    try {
      const started = Date.now();
      const resp = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}&capabilities=1&warehouse_id=wh1`);
      return { data: await resp.json(), elapsed: Date.now() - started };
    } finally {
      await srv.close();
    }
  };
  const slow = await waves({ fetchLatencyMs: LATENCY });
  const fast = await waves({});
  assert.deepEqual(slow.data.checks, fast.data.checks, 'the latency changes no verdict');
  assert.ok(slow.elapsed < 4.5 * LATENCY, `the cold preflight took ${slow.elapsed} ms at ${LATENCY} ms per REST call; it must stay under ${4.5 * LATENCY} ms`);
});

test('REQ-1260: the parallel id lookup keeps the asked form when it has rows and falls back to the other form when it has none (must-keep)', async () => {
  const { eitherIdFound } = require('../lib/useCaseLookup');
  const reads = [];
  const rowsFor = (held) => async (id) => { reads.push(id); return held[id] ? [{ use_case_id: id }] : []; };
  const both = await eitherIdFound('N01-U01', rowsFor({ 'N01-U01': 1, 'AI01-UC01': 1 }), undefined, true);
  assert.equal(both.id, 'N01-U01');
  const other = await eitherIdFound('N01-U01', rowsFor({ 'AI01-UC01': 1 }), undefined, true);
  assert.equal(other.id, 'AI01-UC01');
  assert.equal(other.rows.length, 1);
  assert.equal(reads.length, 4, 'both forms are read at once');
});

// REQ-1260: the use case, history and output reads need nothing from the first REST wave (identity, features, warehouse), so they start with it.
test('REQ-1260: the SQL reads start with the first REST wave, not after it (must fail before the fix)', async () => {
  const LATENCY = 300;
  const waves = async (extra) => {
    const { app } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, ...extra }));
    const srv = await listen(app);
    try {
      const started = Date.now();
      const resp = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}&warehouse_id=wh1`);
      return { data: await resp.json(), elapsed: Date.now() - started };
    } finally {
      await srv.close();
    }
  };
  const slow = await waves({ fetchLatencyMs: LATENCY, sqlLatencyMs: LATENCY });
  const fast = await waves({});
  assert.deepEqual(slow.data.checks, fast.data.checks, 'the latency changes no verdict');
  assert.ok(slow.elapsed < 3.5 * LATENCY, `the cold preflight took ${slow.elapsed} ms at ${LATENCY} ms per call; it must stay under ${3.5 * LATENCY} ms`);
});

// REQ-1260: a result table that already exists is checked by its columns and by the rows of other use cases; the two reads need nothing from each other, so they are one wave.
const EXISTING = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'amr@x' },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'amr@x' },
  { level: 'schema', privilege: 'OWNER', principal: 'amr@x', mine: 'true', me: 'amr@x' },
  { level: 'table', privilege: 'OWNER', principal: 'amr@x', mine: 'true', me: 'amr@x' },
];
test('REQ-1260: the columns read and the other-rows count of an existing result table run together, not one after the other (must fail before the fix)', async () => {
  const LATENCY = 300;
  const run = async (extra) => {
    const { app, state } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, access: EXISTING, columns: ['use_case_id', 'run_id', 'as_of_date', 'churn'].map((column_name, i) => ({ column_name, data_type: 'STRING', ordinal_position: i + 1 })), ...extra }));
    const srv = await listen(app);
    try {
      const started = Date.now();
      const resp = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}&warehouse_id=wh1`);
      return { data: await resp.json(), elapsed: Date.now() - started, state };
    } finally {
      await srv.close();
    }
  };
  const slow = await run({ sqlLatencyMs: LATENCY });
  const fast = await run({});
  assert.deepEqual(slow.data.checks, fast.data.checks, 'the latency changes no verdict');
  assert.match(slow.data.checks.output.detail, /holds only this use case's rows/, 'the result table exists, so the column and count reads run');
  assert.ok(slow.elapsed < 2.5 * LATENCY, `the cold preflight took ${slow.elapsed} ms at ${LATENCY} ms per statement; it must stay under ${2.5 * LATENCY} ms`);
});

// REQ-1260: the columns read is an information_schema read that needs nothing from the access read, so it starts with it; only the row count waits for the access verdict (must fail before the fix).
test('REQ-1260: the columns read of an existing result table starts with the access read, so only the row count follows it', async () => {
  const SLOW = 500;
  const { app } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, access: EXISTING, sqlLatencyMs: 20, sqlLatencyFor: { 'information_schema.columns': SLOW, 'system.information_schema': SLOW },
    columns: ['use_case_id', 'run_id', 'as_of_date', 'churn'].map((column_name, i) => ({ column_name, data_type: 'STRING', ordinal_position: i + 1 })) }));
  const srv = await listen(app);
  try {
    const started = Date.now();
    const data = await (await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}&warehouse_id=wh1`)).json();
    const elapsed = Date.now() - started;
    assert.match(data.checks.output.detail, /holds only this use case's rows/);
    assert.ok(elapsed < 1.6 * SLOW, `the cold preflight took ${elapsed} ms; the access and columns reads are one wave (${SLOW} ms), then the fast count, so it must stay under ${1.6 * SLOW} ms`);
  } finally {
    await srv.close();
  }
});

// REQ-1260: the person's own read of the output access rows (for the new App's offer) needs nothing from the App's read, so a new table with App gaps is one SQL wave, not two (must fail before the fix).
test('REQ-1260: the person read of the output access rows starts with the App read, so a new table is one SQL wave', async () => {
  const SLOW = 500;
  const NEW_TABLE = [{ level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'amr@x' }, { level: 'schema', privilege: 'OWNER', principal: 'amr@x', mine: 'true', me: 'amr@x' }];
  const { app } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, access: NEW_TABLE, sqlLatencyMs: 20, sqlLatencyFor: { 'information_schema': SLOW } }));
  const srv = await listen(app);
  try {
    const started = Date.now();
    const data = await (await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}&warehouse_id=wh1`)).json();
    const elapsed = Date.now() - started;
    assert.ok(elapsed < 1.5 * SLOW, `the cold preflight took ${elapsed} ms; the App read and the person read are one wave (${SLOW} ms)`);
  } finally {
    await srv.close();
  }
});

// REQ-1260: the answer names how long each probe took, so a walk over the bar shows the slowest stage (must fail before the change).
test('REQ-1260: the preflight answer carries each probe duration', async () => {
  const { app } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, sqlLatencyMs: 50 }));
  const srv = await listen(app);
  try {
    const data = await (await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}`)).json();
    for (const name of ['use_case', 'build_history', 'output', 'sources']) {
      assert.equal(typeof data.probe_ms[name], 'number', `probe_ms.${name}`);
    }
    for (const name of ['before_handler', 'handler']) assert.equal(typeof data.probe_ms[name], 'number', `probe_ms.${name}`);
    assert.equal(typeof data.probe_ms.output_access, 'number', 'probe_ms.output_access'); // REQ-1260: the output check's first SQL wave apart from its columns wave
    assert.equal(data.probe_ms.output_checks, 1, 'probe_ms.output_checks counts the output checks (2 = the managed-table re-check ran)'); // REQ-1260
    assert.equal(typeof data.probe_ms.output_schema, 'number', 'probe_ms.output_schema'); // REQ-1260: the schema read after the first wave
    assert.ok(data.probe_ms.output >= 50, `output took ${data.probe_ms.output} ms at 50 ms per statement`);
  } finally {
    await srv.close();
  }
});

// REQ-1260: when the catalog is owned but the schema is not yet created, the output check reads the session to see whether the table's schema is the use case's own; that read needs nothing from the access read, so it starts with it (must fail before the fix).
test('REQ-1260: the session read for a schema not yet created starts with the access read, so the output check is one SQL wave', async () => {
  const SLOW = 500;
  const NO_SCHEMA = [{ level: 'catalog', privilege: 'OWNER', principal: 'amr@x', mine: 'true', me: 'amr@x' }, { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'amr@x' }];
  const { app } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, access: NO_SCHEMA, sqlLatencyMs: SLOW }));
  const srv = await listen(app);
  try {
    const data = await (await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&${OUT}&warehouse_id=wh1`)).json();
    assert.ok(data.probe_ms && data.probe_ms.output < 1.5 * SLOW, `the output check took ${data.probe_ms && data.probe_ms.output} ms; its reads are one wave (${SLOW} ms)`);
  } finally {
    await srv.close();
  }
});

// REQ-1260 must-keep: a table in the use case's own schema (not yet created) still reads the session for its business name.
test('REQ-1260: a table in the use case own schema still reads the session when the schema is not created (must-keep)', async () => {
  const NO_SCHEMA = [{ level: 'catalog', privilege: 'OWNER', principal: 'amr@x', mine: 'true', me: 'amr@x' }, { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'amr@x' }];
  const own = require('../lib/inspireImplement').useCaseOwnSchemas('main.inspire', 'N01-U01', '42', '')[0];
  const { app, state } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, access: NO_SCHEMA }));
  const srv = await listen(app);
  try {
    await (await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&result_table=${own}.n01_u01_results&warehouse_id=wh1`)).json();
    assert.ok((state.sessionReads || 0) >= 1, `no session read for ${own}`);
  } finally {
    await srv.close();
  }
});

// REQ-1260: a result table outside the Inspire-managed schema that cannot be written falls back to the managed table; that table's check needs nothing from the first, so it starts with it (must fail before the fix: two sequential waves).
test('REQ-1260: the managed-table re-check starts with the first output check, so a refused table is still one SQL wave', async () => {
  const SLOW = 500;
  const NO_RIGHTS = [{ level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'amr@x' }];
  const { app } = makeApp(baseOverrides({ forwardedToken: PERSON, readableTables: { tok: [SOURCE] }, access: NO_RIGHTS, sqlLatencyMs: SLOW }));
  const srv = await listen(app);
  try {
    const data = await (await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}&result_table=main.other.churn_out&warehouse_id=wh1`)).json();
    assert.equal(data.probe_ms && data.probe_ms.output_checks, 2, 'the managed-table check was used');
    assert.ok(data.probe_ms.output < 1.5 * SLOW, `the output check took ${data.probe_ms.output} ms; both table checks are one wave (${SLOW} ms)`);
  } finally {
    await srv.close();
  }
});
