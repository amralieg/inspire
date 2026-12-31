const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../lib/runSummary');

test('results_json parses from the VARIANT text the SQL API returns, and anything else is no results', () => {
  assert.deepEqual(S.parseResultsJson('{"executive_summary":"<p>A</p>"}'), { executive_summary: '<p>A</p>' });
  const object = { domains: [] };
  assert.equal(S.parseResultsJson(object), object);
  for (const bad of [null, undefined, '', '   ', '{not json', '[1,2]', '"text"', 7, [1]]) assert.equal(S.parseResultsJson(bad), null, JSON.stringify(bad));
});

test('the run summary is the executive_summary string of results_json and nothing else', () => {
  assert.equal(S.executiveSummaryOf({ executive_summary: '  <p>A</p>\n' }), '<p>A</p>');
  for (const none of [{}, null, { executive_summary: null }, { executive_summary: { markdown: 'an object' } }, { executive_summary: ['a'] },
    { executive_summary: 3 }, { rows: [{ Summary: '<p>a step row</p>' }] }]) {
    assert.equal(S.executiveSummaryOf(none), '', JSON.stringify(none));
  }
});

test('the progressive route reads results_json with one bounded, parameterized statement', () => {
  const s = S.runResultsStatement('`c`.`s`.`__inspire_session`', '42');
  assert.equal(s.sql, 'SELECT results_json FROM `c`.`s`.`__inspire_session` WHERE session_id = :sid LIMIT 1');
  assert.deepEqual(s.parameters, [{ name: 'sid', value: '42', type: 'BIGINT' }]);
});

test('no App code reads a summary from the step rows any more', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  for (const gone of ['SUMMARY_GEN_PROMPT', 'withRunSummary', 'summaryFromSteps', 'summaryStepsStatement', '.Summary']) {
    assert.equal(server.includes(gone), false, gone);
  }
  assert.equal((server.match(/executiveSummaryOf\(/g) || []).length, 2, 'the Review route and the progressive route, through the one reader');
  const page = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'src', 'pages', 'ResultsPage.jsx'), 'utf8');
  for (const gone of ['inspireResultsTextField', 'mergeFreshResultsJson']) assert.equal(page.includes(gone), false, gone);
  assert.match(page, /const summaryParagraphs = executiveSummaryOf\(results\);/);
});

test('REQ-590: the run status carries the time the first use case landed, and it does not move as later steps arrive', () => {
  const step = (at, use_cases) => ({ step_id: at, status: 'ended_success', result_json: { event_at: at, use_cases } });
  const uc = (name) => ({ id: name, name });
  assert.equal(S.firstUseCaseAt([]), null);
  assert.equal(S.firstUseCaseAt(null), null);
  assert.equal(S.firstUseCaseAt([step('2026-01-01T10:00:00Z', [])]), null);
  assert.equal(S.firstUseCaseAt([step('2026-01-01T10:00:00Z', [uc('Example')])]), null, 'a placeholder name is not a use case');
  const first = step('2026-01-01T10:09:00Z', [uc('Predict customer churn')]);
  const later = step('2026-01-01T10:20:00Z', [uc('Forecast demand by region')]);
  assert.equal(S.firstUseCaseAt([later, step('2026-01-01T10:01:00Z', []), first]), '2026-01-01T10:09:00Z');
  assert.equal(S.firstUseCaseAt([first]), S.firstUseCaseAt([first, later]));
  assert.equal(S.firstUseCaseAt([{ status: 'ended_success', last_updated: '2026-01-01T10:05:00Z', result_json: { use_cases: [uc('Score supplier risk')] } }]), '2026-01-01T10:05:00Z');
});

test('REQ-1139: the run status carries time-to-first-use-case in seconds from the run start, not from the first live step', () => {
  const step = (at, use_cases) => ({ step_id: at, status: 'ended_success', result_json: { event_at: at, use_cases } });
  const runStart = '2026-01-01 09:58:00';
  assert.equal(S.ttfucSeconds([], runStart), null);
  assert.equal(S.ttfucSeconds(null, runStart), null);
  assert.equal(S.ttfucSeconds([step('2026-01-01T10:00:00Z', [])], runStart), null);
  const steps = [step('2026-01-01T10:00:00Z', []), step('2026-01-01T10:05:45Z', [{ id: 'a', name: 'Predict customer churn' }])];
  assert.equal(S.ttfucSeconds(steps, runStart), 465);
  assert.equal(S.ttfucSeconds(steps, undefined), null);
  assert.match(S.runStartStatement('`c`.`s`.`__inspire_step_ledger`', 7).sql, /min\(started_at\).*__inspire_step_ledger.*session_id = 7/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), /ttfuc_s: ttfucSeconds\(steps, runStartedAt\)/);
});
