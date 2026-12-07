// REQ-628b: the two kept names are renamed ('Let go/inspire decide', job prefix 'go/inspire - '); the old values still read the same.
const test = require('node:test');
const assert = require('node:assert/strict');
const { inspireJobName, legacyJobName, isInspireJobName } = require('../lib/jobNames');
const { genieNotebookJobName, latestGenieNotebookRun } = require('../lib/genieNotebookJob');
const { implementJobName } = require('../lib/inspireImplement');
const { notebookParamsFromSessionForGenerateRun } = require('../lib/inspireSessionParams');
const { labelBeforeLaunch } = require('../lib/appTableLabels');

test('REQ-628b jobs are named go/inspire - ...; both prefixes match', () => {
  assert.equal(inspireJobName('Acme', 'x'), 'go/inspire - Acme - x');
  assert.equal(genieNotebookJobName('42'), 'go/inspire - Databricks AI - 42');
  assert.equal(implementJobName('N01-U01', 'Predict churn', 2), 'go/inspire - MVP - N01-U01 Predict churn - v2');
  assert.equal(implementJobName('', '', null), 'go/inspire - MVP - v1');
  assert.equal(legacyJobName('go/inspire - MVP - v1'), 'Inspire AI - MVP - v1');
  for (const n of ['go/inspire - Acme', 'Inspire AI - Acme', 'Inspire AI Demo Pipeline - Acme', 'go/inspire - Demo Pipeline - A']) assert.ok(isInspireJobName(n), n);
  for (const n of ['Inspire AIx - a', 'my go/inspire - a', '']) assert.ok(!isInspireJobName(n), n);
});

function jobsNamed(...names) {
  const asked = [];
  return {
    asked,
    fetchJson: async (p) => {
      if (p.startsWith('/api/2.1/jobs/list')) {
        const name = decodeURIComponent(p.match(/name=([^&]*)/)[1]);
        asked.push(name);
        return { ok: true, data: { jobs: names.includes(name) ? [{ job_id: 5, created_time: 1, settings: { name } }] : [] } };
      }
      return { ok: true, data: { runs: [{ run_id: 9, state: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' } }] } };
    },
  };
}

test('REQ-628b a session job made under the old "Inspire AI - Databricks AI" prefix is still found', async () => {
  const f = jobsNamed('Inspire AI - Databricks AI - 7');
  const run = await latestGenieNotebookRun(f.fetchJson, '7');
  assert.equal(run.job_id, 5);
  assert.equal(f.asked[0], 'go/inspire - Databricks AI - 7');
});

test('REQ-628b a session job made under the oldest "Inspire AI - Genie Code" name is still found', async () => {
  const run = await latestGenieNotebookRun(jobsNamed('Inspire AI - Genie Code - 7').fetchJson, '7');
  assert.equal(run.job_id, 5);
});

test('REQ-628b a new-named job is found first', async () => {
  const f = jobsNamed('go/inspire - Databricks AI - 7', 'Inspire AI - Databricks AI - 7');
  await latestGenieNotebookRun(f.fetchJson, '7');
  assert.deepEqual(f.asked, ['go/inspire - Databricks AI - 7']);
});

test('REQ-628b a saved "Let Inspire Decides" session launches as "Let go/inspire decide"', () => {
  const base = { business_name: 'A', inspire_database_name: 'd', table_election_mode: 'Let Inspire Decides' };
  assert.equal(notebookParamsFromSessionForGenerateRun(base, '1')['04_table_election'], 'Let go/inspire decide');
  assert.equal(notebookParamsFromSessionForGenerateRun({ ...base, table_election_mode: '' }, '1')['04_table_election'], 'Let go/inspire decide');
  assert.equal(notebookParamsFromSessionForGenerateRun({ ...base, table_election_mode: 'All Tables' }, '1')['04_table_election'], 'All Tables');
});

test('REQ-628b the labelling step runs for both spellings and skips the other choices', async () => {
  const deps = { log: () => {}, modelNames: async () => [], callModel: async () => '', run: async () => {}, listScope: async () => { throw new Error('stop'); } };
  for (const v of ['Let Inspire Decides', 'Let go/inspire decide']) {
    const r = await labelBeforeLaunch({ '04_table_election': v }, deps, { budgetMs: 1000 });
    assert.notEqual(r.skipped, 'election', v);
  }
  assert.equal((await labelBeforeLaunch({ '04_table_election': 'All Tables' }, deps)).skipped, 'election');
});

test('REQ-628b the App-owner and step-name matchers parse (the rename left an unescaped slash) and read both spellings', () => {
  const src = require('fs').readFileSync(require.resolve('../lib/inspireImplement'), 'utf8');
  const re = new Function(`return ${src.match(/const APP_OWNER_RE = (\/.*\/);/)[1]}`)();
  for (const d of ['go/inspire use case N01-U01 (session 5)', 'Inspire use case N01-U01 (session 5)']) assert.equal(re.exec(d)[1], 'N01-U01', d);
});
