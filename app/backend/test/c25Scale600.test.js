// REQ-619 (RC11J-scale600-01/02): a 600 use case run loads. Live rows are about 45 KB each, 33 KB of it code_structure_mandate, a column no
// page reads; the warehouse refuses an INLINE answer over 25 MB. These tests answer from a warehouse stub that applies the same cap.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const SID = '1796195023323620600';
const N = 600;
const INLINE_CAP = 25 * 1024 * 1024;
const fill = (label, bytes) => `${label} `.repeat(Math.ceil(bytes / (label.length + 1))).slice(0, bytes);
// The live column sizes, in bytes: code_structure_mandate 33 KB, the other agent-only columns about 12 KB together.
const HEAVY = { code_structure_mandate: 33000, directly_involved_schema: 3000, foreign_key_relationships: 2500, available_tables_listing: 3500, technique_implementation_guidance: 3000 };
const useCaseRow = (i) => ({
  id: `N${String(i).padStart(3, '0')}-U01`, session_id: SID, use_case: `Scale case ${i}`, statement: `Statement ${i}`, business_domain: `Domain ${i % 12}`,
  priority_score: '3', quality_score: '3', inspire_score: '6.5', ...Object.fromEntries(Object.entries(HEAVY).map(([c, n]) => [c, fill(c, n)])),
});
const ROWS = Array.from({ length: N }, (_, i) => useCaseRow(i + 1));

// Answers `SELECT <list> FROM __inspire_usecases`: the list is read as a warehouse reads it, `*` less any `EXCEPT (...)` or an explicit list.
function useCaseWarehouse(sent) {
  return (sql) => {
    if (!/__inspire_usecases/.test(sql) || !/^\s*SELECT\b/i.test(sql) || /table_scope|AS usecase_count|\bAS title\b/.test(sql)) return null;
    const head = /^\s*SELECT\s+([\s\S]*?)\s+FROM\s/i.exec(sql)[1];
    sent.push(head);
    const all = Object.keys(ROWS[0]);
    const except = ((/^\*\s+EXCEPT\s*\(([^)]*)\)$/i.exec(head) || [])[1] || '').split(',').map((c) => c.trim()).filter(Boolean);
    const columns = head === '*' || except.length ? all.filter((c) => !except.includes(c)) : head.split(',').map((c) => c.trim());
    const wanted = columns.filter((c) => all.includes(c));
    const data = ROWS.map((r) => wanted.map((c) => r[c]));
    if (Buffer.byteLength(JSON.stringify(data)) > INLINE_CAP) return { statement_id: 's1', status: { state: 'FAILED', error: { message: 'Result exceeds the INLINE size limit of 25 MiB.' } } };
    return S.sqlResult(wanted, data);
  };
}

const LIST = `/api/inspire/usecases?inspire_database=main.inspire&warehouse_id=wh1`;

test('the usecases route does not select code_structure_mandate, for one session and for all_sessions=1 (REQ-619 a)', async () => {
  const sent = [];
  S.reset({ sqlHook: useCaseWarehouse(sent), sessionList: [{ session_id: SID, business_name: 'Scale', completed_percent: 100, create_at: '2026-11-02T10:00:00Z', business_runs: 1, business_rank: 1 }] });
  const one = await S.request('GET', `${LIST}&session_id=${SID}`, { person: 'reader@example.com' });
  assert.equal(one.status, 200, one.text.slice(0, 200));
  const all = await S.request('GET', `${LIST}&all_sessions=1`, { person: 'reader@example.com' });
  assert.equal(all.status, 200, all.text.slice(0, 200));
  assert.equal(sent.length, 2, `both routes read the use case table: ${sent.map((s) => s.slice(0, 80))}`);
  for (const head of sent) {
    assert.ok(!(head === '*') && !/code_structure_mandate/.test(head.replace(/^\*\s+EXCEPT\s*\([^)]*\)$/i, '')), `the select list must leave out code_structure_mandate: ${head.slice(0, 200)}`);
    assert.ok(/EXCEPT/i.test(head) ? /code_structure_mandate/.test(head) : true, 'an EXCEPT list names code_structure_mandate');
  }
  for (const r of [...one.data.usecases, ...all.data.usecases]) assert.equal(r.code_structure_mandate, undefined);
});

test('the usecases answer for 600 live-shaped rows is under 10 MB (REQ-619 b)', async () => {
  S.reset({ sqlHook: useCaseWarehouse([]) });
  const got = await S.request('GET', `${LIST}&session_id=${SID}`, { person: 'reader@example.com' });
  assert.equal(got.status, 200, got.text.slice(0, 200));
  assert.equal(got.data.count, N);
  assert.ok(Buffer.byteLength(got.text) < 10 * 1024 * 1024, `answer is ${(Buffer.byteLength(got.text) / 1048576).toFixed(1)} MB`);
  for (const f of ['id', 'Name', 'Statement', 'Business Domain', 'Priority', 'Quality', 'inspire_score']) assert.ok(got.data.usecases[0][f] !== undefined, `${f} is still read by the pages`);
});

test('the steps route answers 200 for a 600 use case run with live-shaped step rows (REQ-619 c)', async () => {
  const STEP_COLUMNS = ['step_id', 'event_id', 'session_id', 'last_updated', 'stage_name', 'step_name', 'sub_step_name', 'progress_increment', 'message', 'status', 'result_json'];
  const rows = ROWS.flatMap((r, i) => [0, 1, 2].map((k) => [`${i}-${k}`, `e${i}-${k}`, SID, '2026-11-02T10:00:00Z', 'Generate', `Use case ${r.id}`, `part ${k}`, '0.01', 'ok', 'ended_success',
    JSON.stringify({ use_case: r.use_case, id: r.id, detail: fill('detail', 4000) })]));
  S.reset({ sqlHook: (sql) => {
    if (!/__inspire_step/.test(sql)) return null;
    if (Buffer.byteLength(JSON.stringify(rows)) > INLINE_CAP) return { statement_id: 's1', status: { state: 'FAILED', error: { message: 'Result exceeds the INLINE size limit of 25 MiB.' } } };
    return S.sqlResult(STEP_COLUMNS, rows);
  } });
  const got = await S.request('GET', `/api/inspire/steps?inspire_database=main.inspire&warehouse_id=wh1&session_id=${SID}`, { person: 'reader@example.com' });
  assert.equal(got.status, 200, got.text.slice(0, 200));
  assert.equal(got.data.count, N * 3);
});

test('the all-sessions usecases answer for 600 live-shaped rows loads and stays under 10 MB (REQ-619 d)', async () => {
  S.reset({ sqlHook: useCaseWarehouse([]), sessionList: [{ session_id: SID, business_name: 'Scale', completed_percent: 100, create_at: '2026-11-02T10:00:00Z', business_runs: 1, business_rank: 1 }] });
  const got = await S.request('GET', `${LIST}&all_sessions=1`, { person: 'reader@example.com' });
  assert.equal(got.status, 200, got.text.slice(0, 200));
  assert.equal(got.data.usecases.length, N);
  assert.ok(Buffer.byteLength(got.text) < 10 * 1024 * 1024, `answer is ${(Buffer.byteLength(got.text) / 1048576).toFixed(1)} MB`);
});
