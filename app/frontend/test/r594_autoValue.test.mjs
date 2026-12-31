// REQ-594h: every generated use case has a value from default assumptions (the bulk worker saves the defaults even with no model;
// the auto run picks every use case with no saved value, tables or not). REQ-594k: what the run saved against consultant cost.
// REQ-594j (decision 3A): the senior principal consultant persona is an OFFLINE grader (script + rubric + fixtures), never a runtime round.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { valueWorker } from '../src/lib/valueBulk.js';
import * as bulk from '../src/lib/valueBulk.js';

const optional = async (path) => { try { return await import(path); } catch (err) { return { __missing: err.message }; } };
const plan = (model) => ({ case_noun: 'record', case_filter: null, groupings: [], grouping: '', metrics: [], model, model_reason: 'no endpoint', table: 'main.s.t', date_column: 'd', days: 365,
  basis: model ? 'use_case' : 'defaults', groups: [{ g: 'Other', records_per_year: 1000, metrics: {} }],
  drivers: [{ id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', on: true, why: '', asks: [{ id: 'people', label: 'People', kind: 'count', source: 'estimate', default: 1, why: '' }] }] });

test('T-594-h-01: a plan with no model is saved from its default assumptions, marked as defaults and not as calculated', async () => {
  const saves = [];
  const worker = valueWorker({ apiPostJson: async () => ({ plan: plan(null) }), inspireDatabase: 'c.s', warehouseId: 'w', sessionId: 1,
    save: async (id, table, answers) => { saves.push({ id, table, answers }); return { version: 1 }; } });
  await worker({ id: 'N01-U01', table: 'main.s.t' });
  assert.equal(saves.length, 1, 'saved once');
  assert.equal(saves[0].answers.source, 'defaults');
  assert.notEqual(saves[0].answers.calculated, true);
});

test('T-594-h-02: the auto run takes every use case with no saved value, including one with no table', () => {
  assert.equal(typeof bulk.autoValueItems, 'function', 'valueBulk.autoValueItems is missing');
  const ucs = [{ id: 'A', name: 'A', table: 'main.s.a' }, { id: 'B', name: 'B', table: '' }, { id: 'C', name: 'C', table: 'main.s.c' }];
  const items = bulk.autoValueItems(ucs, { C: { yearly: { total: { amount: 5 } } } });
  assert.deepEqual(items.map((i) => i.id), ['A', 'B'], 'C already has a value');
  assert.ok(items.every((i) => !i.skip), 'nothing is skipped, no table included');
});

test('T-594-k-01: consultant cost saved = hours per use case, MVP and doc x the rate; the rate is editable', async () => {
  const m = await optional('../src/lib/consultantSaved.js');
  assert.ok(!m.__missing, `src/lib/consultantSaved.js is missing: ${m.__missing}`);
  assert.deepEqual(m.CONSULTANT_DEFAULTS, { rate_per_hour: 250, currency: 'USD', hours_per_use_case: 6, hours_per_mvp: 80, hours_per_doc: 16 });
  const got = m.consultantSaved({ use_cases: 40, mvps: 2, docs: 3 });
  assert.equal(got.hours, 448);
  assert.equal(got.amount, 112000);
  assert.equal(m.consultantSaved({ use_cases: 40, mvps: 2, docs: 3 }, { rate_per_hour: 100 }).amount, 44800);
  assert.equal(m.consultantSaved({}).amount, 0, 'nothing made, nothing saved');
});

const APP = new URL('../../', import.meta.url).pathname;
test('T-594-j-01: the persona grader is a script with a 5-8 criterion rubric, a pass bar and neutral fixtures', async () => {
  const script = `${APP}scripts/value_persona_grade.mjs`;
  assert.ok(existsSync(script), 'app/scripts/value_persona_grade.mjs is missing');
  const g = await import(script);
  assert.ok(g.RUBRIC.length >= 5 && g.RUBRIC.length <= 8, '5 to 8 criteria');
  for (const c of g.RUBRIC) assert.ok(c.id && c.question && c.weight > 0, `criterion ${c.id} has a question and a weight`);
  assert.equal(g.RUBRIC.reduce((s, c) => s + c.weight, 0), 100);
  assert.equal(g.PASS_BAR, 80);
  const dir = `${APP}scripts/value_persona_fixtures`;
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
  assert.ok(files.length >= 3, 'at least 3 fixtures');
  for (const f of files) assert.ok(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')).use_cases?.length, `${f} holds use cases`);
});

test('T-594-j-02: the verdict is deterministic from the scores: weighted sum, a pass needs the bar and no criterion under 50', async () => {
  const script = `${APP}scripts/value_persona_grade.mjs`;
  assert.ok(existsSync(script), 'app/scripts/value_persona_grade.mjs is missing');
  const g = await import(script);
  const all = (n) => Object.fromEntries(g.RUBRIC.map((c) => [c.id, n]));
  assert.deepEqual(g.verdictOf(all(90)), { score: 90, pass: true, weak: [], pillars: { top_value: 90, value_accuracy: 90, working_mvps: 90, story: 90 }, weakPillars: [] });
  assert.equal(g.verdictOf(all(70)).pass, false);
  const one = { ...all(95), [g.RUBRIC[0].id]: 40 };
  assert.equal(g.verdictOf(one).pass, false, 'one criterion under 50 fails the run');
  assert.deepEqual(g.verdictOf(one).weak, [g.RUBRIC[0].id]);
  const [system] = g.gradeMessages({ use_cases: [{ name: 'X' }] });
  assert.match(system.content, /senior principal/i);
  assert.match(system.content, /explicit/i, 'the prompt says the explicit user input wins');
});

test('REQ-594 L7: the docs model and the Monitor feed real MVP and document counts to consultantSaved', async () => {
  const { buildAgentModel } = await import('../src/lib/docgen/agentModel.js');
  const uc = (No, extra = {}) => ({ No, Name: `Case ${No}`, usecase: `Case ${No}`, 'Business Domain': 'Sales', Subdomain: 'S', ...extra });
  const m = buildAgentModel({ businessName: 'Acme', useCases: [uc('N01-U01', { notebook_path: '/Workspace/a.ipynb' }), uc('N01-U02')], values: {}, summary: [], foundations: [], language: 'English', date: '2026-11-30' });
  assert.equal(m.value.consultant.hours, 2 * 6 + 1 * 80 + 1 * 16, '2 use cases, 1 MVP (a notebook), 1 document');
  const monitor = (await import('node:fs')).readFileSync(new URL('../src/pages/MonitorPage.jsx', import.meta.url), 'utf8');
  assert.match(monitor, /consultantSaved\(\{[^}]*mvps:/, 'Monitor passes the MVP count');
});
