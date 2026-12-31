const { maskPrivate, nameLabels } = require('./redact');
const IMPLEMENT_OUTPUT_LABELS = require('./implementOutputLabels.json');
const { parseExactJson } = require('./exactJson');
const { MVP_REPAIR_PHASE, mvpFailureOf, mvpStages } = require('../../frontend/src/lib/mvpProgress.js');
const { statusWarnings } = require('../../frontend/src/lib/implementControl.js');
const { splitTechnical } = require('../../frontend/src/lib/plainText.js');
const STEP_LIMIT = 200;
const ERROR_LIMIT = 50;
const FEED_NOTE_LIMIT = 60;
const HISTORY_LIMIT = 10;
const ISSUE_ERROR_LIMIT = 600;
const TEXT_LIMIT = 2000;
const STEP_FIELDS = ['phase', 'round', 'rounds', 'attempt', 'attempts', 'repair', 'terminal', 'failure', 'spec_version', 'status', 'error_code', 'error_class', 'code', 'sqlstate'];
const STEP_NUMBER_FIELDS = new Set(['round', 'rounds', 'attempt', 'attempts', 'spec_version']);
const STEP_TEXT_FIELDS = ['error', 'error_message', 'exception', 'reason', 'why', 'stack', 'traceback', 'trace'];
const ENUM_WORD = /^(?:[A-Z][A-Z0-9_]*(?:\.[A-Z0-9_]+)*|[a-z][a-z0-9_]*)$/;
const ID_WORD = /^[A-Za-z0-9_-]{1,40}$/;
const COLUMN_KEY = /(?:^|_)(?:column|columns|col|cols|field|fields|measure|dimension|dimensions|group_by|order_by|partition_by)$/i;
const TABLE_KEY = /(?:^|_)(?:table|tables|view|views|source|sources|result_table)$/i;
const VALUE_KEY = /^(?:value|values|samples?|sample_values|examples?|top_values|distinct_values|min|max|target|targets|default|defaults)$/i;
const NAME_MAP_KEY = /^(?:tables|columns|swaps|profiles|data_profiles)$/i;
const IDENT = /^[A-Za-z_][A-Za-z0-9_$-]*$/;
const TABLE_NAME = /^`?[^`.\s]+`?\.`?[^`.\s]+`?\.`?[^`.\s]+`?$/;
const ERROR_CODE = /^[A-Z][A-Z0-9]*_[A-Z0-9_]*(?:\.[A-Z0-9_]+)*$/;
const CLOUDS = [[/\.(?:azure)?databricks\.net$/i, 'Azure'], [/\.gcp\.databricks\.com$/i, 'GCP'], [/\.(?:cloud\.)?databricks\.com$/i, 'AWS']];

const str = (v) => (v == null ? '' : String(v));
const isMap = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

function cloudOf(host) {
  let name = str(host).trim();
  try { name = new URL(/^[a-z]+:\/\//i.test(name) ? name : `https://${name}`).hostname; } catch { return 'unknown'; }
  const hit = CLOUDS.find(([re]) => re.test(name));
  return hit ? hit[1] : 'unknown';
}

function parsed(value) {
  if (typeof value !== 'string') return value;
  const t = value.trim();
  if (!t.startsWith('{') && !t.startsWith('[')) return value;
  try { return parseExactJson(t); } catch { return value; }
}

function harvestNames(status, ctx) {
  const business = str(ctx.business).trim();
  const known = { catalog: [], schema: [], table: [], column: [], business: [business, business.replace(/[^A-Za-z0-9._-]+/g, '_')], app: [], value: [] };
  const addTable = (name) => {
    const parts = str(name).replace(/`/g, '').split('.');
    if (parts.length === 3) {
      known.catalog.push(parts[0]);
      known.schema.push(parts[1]);
      known.table.push(parts[2]);
    } else if (parts.length === 1 && IDENT.test(parts[0])) known.table.push(parts[0]);
  };
  const addColumn = (name) => { if (IDENT.test(str(name))) known.column.push(str(name)); };
  const walk = (value, key, depth) => {
    if (depth > 12 || value == null) return;
    const v = parsed(value);
    if (VALUE_KEY.test(key) && (typeof v === 'string' || typeof v === 'number')) {
      if (str(v).trim()) known.value.push(str(v).trim());
      return;
    }
    if (typeof v === 'string') {
      if (TABLE_NAME.test(v.trim())) addTable(v.trim());
      else if (COLUMN_KEY.test(key)) addColumn(v.trim());
      else if (TABLE_KEY.test(key)) addTable(v.trim());
      return;
    }
    if (Array.isArray(v)) {
      v.forEach((x) => walk(x, key, depth + 1));
      return;
    }
    if (!isMap(v)) return;
    for (const [k, x] of Object.entries(v)) {
      if (TABLE_NAME.test(k)) addTable(k);
      else if (NAME_MAP_KEY.test(key) && IDENT.test(k)) (COLUMN_KEY.test(key) ? addColumn : addTable)(k);
      walk(x, k, depth + 1);
    }
  };
  for (const row of status.history || []) {
    walk(row.spec_json, 'spec_json', 0);
    walk(row.data_profiles, 'data_profiles', 0);
    walk(row.genie_widgets, 'genie_widgets', 0);
    walk(row.asset_status, 'asset_status', 0);
    if (row.app_name) known.app.push(str(row.app_name));
  }
  if (status.app_status && status.app_status.name) known.app.push(str(status.app_status.name));
  return known;
}

function timeOf(value) {
  const at = Date.parse(str(value));
  return Number.isFinite(at) ? at : null;
}

function lastMoment(status) {
  const times = [
    ...(status.steps || []).map((s) => timeOf(s.last_updated)),
    ...(status.feed || []).map((f) => timeOf(f.until || f.at)),
    timeOf(status.latest && status.latest.updated_at),
    timeOf(status.latest && status.latest.created_at),
  ].filter((t) => t !== null);
  return times.length ? Math.max(...times) : 0;
}

function payloadOf(row) {
  const p = parsed(row && row.result_json);
  return isMap(p) ? p : {};
}

function failingStage(stages) {
  return stages.find((s) => s.state === 'error')
    || stages.find((s) => s.state === 'running' || s.state === 'next')
    || [...stages].reverse().find((s) => !['waiting', 'skipped', 'not_reached'].includes(s.state))
    || null;
}

function plainError(status, stage) {
  const latest = status.latest || {};
  const raw = (stage && stage.state === 'error' && stage.message)
    || (status.stalled && status.stalled.reason)
    || (latest.status === 'failed' ? latest.status_message : '')
    || (status.latest ? '' : [...(status.steps || [])].reverse().find((r) => r && r.status === 'ended_error' && r.message)?.message)
    || '';
  const { details } = splitTechnical(raw);
  return { plain: raw, codes: [...new Set(details.filter((d) => ERROR_CODE.test(d)))] };
}

function buildDiagnostics(status, ctx = {}) {
  const label = nameLabels();
  const known = harvestNames(status, ctx);
  const masked = (text) => maskPrivate(str(text).replace(/\s+/g, ' ').trim(), { label, known, hosts: [ctx.host], keep: [`${ctx.catalog}.${ctx.schema}`] });
  const useCase = ID_WORD.test(str(ctx.useCaseId)) ? str(ctx.useCaseId) : '';
  const prose = (text) => masked(text).slice(0, TEXT_LIMIT);
  const word = (value) => (ENUM_WORD.test(str(value).trim()) ? str(value).trim() : prose(value));
  const time = prose;
  const num = prose;
  const latest = status.latest || null;
  const stamp = ctx.stamp || {};
  const now = lastMoment(status);
  const stages = latest ? mvpStages(status.steps || [], latest, { now, stalled: status.stalled || null }) : [];
  const failure = latest ? mvpFailureOf(status.steps || [], latest) : null;
  const stage = failingStage(stages);
  const shownError = plainError(status, stage);
  const error = prose(shownError.plain);
  const codes = shownError.codes.join(', ');
  const version = str(stamp.version) || 'unknown';
  const lines = [];
  const add = (...items) => lines.push(...items);
  const section = (title) => add('', title);

  add('go/inspire build diagnostics');
  add(`App and agent version: ${version}`);
  add(`App build: ${str(stamp.shell).slice(0, 16) || 'unknown'}`);
  add(`Cloud: ${cloudOf(ctx.host)}`);
  add(`Use case: ${useCase || (ctx.useCaseId ? TEXT : 'unknown')}`);
  if (!latest) add('Build: go/inspire has no build of this use case yet.');
  if (latest) {
    add(`Build version: v${num(latest.spec_version)}${latest.based_on_version != null && latest.based_on_version !== '' ? ` (based on v${num(latest.based_on_version)})` : ''}`);
    add(`Build status: ${word(latest.status) || 'unknown'}`);
    if (latest.change_classes) add(`Change: ${str(latest.change_classes).split(',').map(word).filter(Boolean).join(', ')}`);
    add(`Created: ${time(latest.created_at) || 'unknown'}`);
    add(`Updated: ${time(latest.updated_at) || 'unknown'}`);
    add(`Job id: ${num(latest.job_id) || 'none'}`);
    add(`Build run id: ${num(latest.implement_run_id) || 'none'}`);
    add(`Preview run id: ${num(latest.last_preview_run_id) || 'none'}`);
    if (latest.result_rows != null && latest.result_rows !== '') add(`Result rows: ${num(latest.result_rows)}`);
    if (latest.status_message) add(`Status message: ${prose(latest.status_message)}`);
  }
  if (status.stalled) {
    add(`Stalled: ${status.stalled.ended ? 'the build run ended' : 'no update for a while'}${status.stalled.run_id ? `, run id ${num(status.stalled.run_id)}` : ''}`);
    if (status.stalled.reason) add(`Stalled reason: ${prose(status.stalled.reason)}`);
  }
  if (stage) add(`Step: ${prose(stage.label)}`);
  const errorClass = (status.steps || []).map((r) => payloadOf(r).error_class).filter((c) => typeof c === 'string' && c.trim()).pop();
  if (errorClass) add(`Error class: ${word(errorClass)}`);
  if (error) add(`Error: ${error}`);
  if (codes) add(`Error code: ${codes}`);

  // REQ-618: every error the person hit, by source: the job (launch refusal, run message, task error and trace), Genie, the App (a refused read or its crash).
  const app = status.app_status;
  const sources = [
    ['Job', [latest && latest.status === 'failed' && latest.status_message, ...((status.runs && status.runs.runs) || []).filter((r) => r.message && /FAIL|ERROR|CANCEL/i.test(r.state)).map((r) => r.message),
      status.runs && status.runs.ok === false && status.runs.error, status.run_error && `${status.run_error.message || ''} ${status.run_error.trace || ''}`]],
    ['Genie', (status.feed || []).filter((f) => f.kind === 'error').map((f) => f.text)],
    [IMPLEMENT_OUTPUT_LABELS.app, [app && !app.ok && app.error, app && app.ok && /CRASH|FAIL|ERROR/i.test(`${app.app_state} ${app.deployment_state}`) && [app.app_message, app.deployment_message].join(' ')]],
  ].flatMap(([name, items]) => [...new Set(items.filter((t) => t && String(t).trim()).map(prose))].map((t) => `- ${name}: ${t}`));
  if (sources.length) {
    section(`Errors (${sources.length}${sources.length > ERROR_LIMIT ? `, first ${ERROR_LIMIT} shown` : ''})`);
    add(...sources.slice(0, ERROR_LIMIT));
  }

  section(`Stages (${stages.length})`);
  if (!stages.length) add('- none recorded');
  for (const s of stages) {
    const rounds = s.round ? `, round ${s.round}${s.rounds ? ` of ${s.rounds}` : ''}` : '';
    add(`- ${prose(s.label)}: ${word(s.state)}${s.elapsed ? `, ${s.elapsed}` : ''}${rounds}${s.message ? `: ${prose(s.message)}` : ''}`);
  }

  const steps = status.steps || [];
  const shownSteps = steps.slice(-STEP_LIMIT);
  section(`Steps (${steps.length}${steps.length > shownSteps.length ? `, last ${shownSteps.length} shown` : ''})`);
  if (!steps.length) add('- none recorded');
  for (const row of shownSteps) {
    const payload = payloadOf(row);
    const facts = STEP_FIELDS.filter((k) => payload[k] != null && payload[k] !== '' && !isMap(payload[k]) && !Array.isArray(payload[k]))
      .map((k) => `${k} ${STEP_NUMBER_FIELDS.has(k) ? num(payload[k]) : word(payload[k])}`);
    const texts = STEP_TEXT_FIELDS.filter((k) => typeof payload[k] === 'string' && payload[k].trim()).map((k) => `${k}: ${prose(payload[k])}`);
    const head = [time(row.last_updated), prose(row.step_name), prose(row.sub_step_name), word(row.status)].filter(Boolean).join(' | ');
    add(`- ${head}${facts.length ? ` | ${facts.join(', ')}` : ''}`);
    if (row.message) add(`  message: ${prose(row.message)}`);
    for (const t of texts) add(`  ${t}`);
  }

  if (failure && failure.rounds.length) {
    section(`${MVP_REPAIR_PHASE} rounds (${failure.rounds.length}${failure.terminal ? ', stopped' : ''})`);
    for (const r of failure.rounds) {
      add(`- attempt ${num(r.attempt)}: ${prose(r.repair)}${r.error ? `; error: ${prose(r.error)}` : ''}${r.why ? `; why: ${prose(r.why)}` : ''}`);
    }
  }

  const warnings = statusWarnings(latest);
  section(`Warnings (${warnings.length})`);
  if (!warnings.length) add('- none');
  for (const w of warnings) add(`- ${prose(w)}`);

  // The record also keeps containers that are not parts of the build (the grants and permissions records); they are not listed.
  const NOT_PARTS = new Set(['grants', 'permissions']);
  const assets = latest ? parsed(latest.asset_status) : null;
  const parts = isMap(assets) ? Object.keys(assets).filter((k) => !NOT_PARTS.has(k)) : [];
  if (parts.length) {
    section(`Parts (${parts.length})`);
    const partNo = {};
    for (const key of parts) {
      const raw = assets[key];
      const a = isMap(raw) ? raw : {};
      const kind = key.includes(':') ? key.split(':')[0] : key;
      partNo[kind] = (partNo[kind] || 0) + (key.includes(':') ? 1 : 0);
      const name = key.includes(':') ? `${word(kind)} part ${partNo[kind]}` : word(key);
      const checks = Array.isArray(a.vibes_checks) ? a.vibes_checks : [];
      const missing = checks.filter((c) => isMap(c) && c.status !== 'done').length;
      const facts = [a.state ? word(a.state) : '', a.spec_version != null ? `v${num(a.spec_version)}` : '', checks.length ? `${checks.length - missing} of ${checks.length} vibe checks done` : ''].filter(Boolean);
      add(`- ${name}: ${facts.join(', ') || 'no state'}${a.reason ? `: ${prose(a.reason)}` : ''}`);
    }
  }

  const runs = status.runs || null;
  section(`Job runs (${runs && Array.isArray(runs.runs) ? runs.runs.length : 0})`);
  if (runs && !runs.ok) add(`- go/inspire could not list the runs: ${prose(runs.error)}`);
  if (!runs) add('- none');
  for (const r of (runs && runs.runs) || []) {
    const facts = [r.state ? word(r.state) : '', r.started ? `started ${time(r.started)}` : '', r.duration_s ? `${num(r.duration_s)}s` : '', r.trigger ? `trigger ${word(r.trigger)}` : '', r.profile ? `profile ${word(r.profile)}` : ''].filter(Boolean);
    add(`- run ${num(r.run_id)}: ${facts.join(', ')}${r.message ? `: ${prose(r.message)}` : ''}`);
  }

  if (app) {
    section(IMPLEMENT_OUTPUT_LABELS.app);
    if (!app.ok) add(`- ${prose(app.error)}`);
    else {
      add(`- state ${word(app.app_state) || 'unknown'}, compute ${word(app.compute_state) || 'unknown'}, deployment ${word(app.deployment_state) || 'unknown'}${app.deployed_at ? `, deployed ${time(app.deployed_at)}` : ''}`);
      if (app.app_message) add(`  app message: ${prose(app.app_message)}`);
      if (app.deployment_message) add(`  deployment message: ${prose(app.deployment_message)}`);
    }
  }

  const feed = status.feed || [];
  const said = feed.filter((f) => f.kind === 'message' || (f.text && !['error', 'note'].includes(f.kind)));
  const activity = feed.filter((f) => f.kind === 'activity');
  const turns = feed.filter((f) => f.kind === 'turn_done').length;
  const feedRuns = feed.filter((f) => f.kind === 'run');
  const feedErrors = feed.filter((f) => f.kind === 'error');
  const notes = feed.filter((f) => f.kind === 'note');
  section(`Genie and relay rounds (${feed.length} entries)`);
  add(`- Genie turns completed: ${turns}`);
  add(`- Genie messages: ${said.length} (their text is left out)`);
  add(`- Genie commands: ${activity.reduce((n, f) => n + (Number(f.commands) || 0), 0)}, failed: ${activity.reduce((n, f) => n + (Number(f.failed) || 0), 0)}, files edited: ${new Set(activity.flatMap((f) => f.files || [])).size}`);
  for (const r of feedRuns) add(`- ${time(r.at)} run ${num(r.run_id)}${r.check ? ' (alert check)' : ''}: ${word(r.state)}${r.result ? ` / ${word(r.result)}` : ''} after ${num(r.seconds)}s`);
  for (const f of feedErrors) add(`- ${time(f.at)} Genie error${f.phase ? ` in ${word(f.phase)}` : ''}: ${prose(f.text)}`);
  const shownNotes = notes.slice(-FEED_NOTE_LIMIT);
  if (notes.length > shownNotes.length) add(`- ${notes.length - shownNotes.length} earlier relay notes left out`);
  for (const f of shownNotes) add(`- ${time(f.at)} relay: ${prose(f.text)}`);

  const earlier = (status.history || []).slice(1, 1 + HISTORY_LIMIT);
  if (earlier.length) {
    section(`Earlier versions (${(status.history || []).length - 1})`);
    for (const row of earlier) {
      add(`- v${num(row.spec_version)}: ${word(row.status) || 'unknown'}, updated ${time(row.updated_at) || 'unknown'}${row.status_message ? `: ${prose(row.status_message)}` : ''}`);
    }
  }

  const text = `${lines.join('\n')}\n`;
  const where = stage ? `${prose(stage.label)} (${word(stage.state)})` : 'not started';
  const title = `Build ${latest ? word(latest.status) || 'issue' : 'issue'} at ${stage ? prose(stage.label) : 'start'} in go/inspire ${version}`;
  const body = [
    `go/inspire version: ${version}`,
    `Cloud: ${cloudOf(ctx.host)}`,
    `Build step: ${where}`,
    `Error: ${error.slice(0, ISSUE_ERROR_LIMIT) || 'none shown'}`,
    ...(codes ? [`Error code: ${codes}`] : []),
    '',
    'What I did before it happened:',
    '',
    'Full technical report (paste it below):',
    '',
  ].join('\n');
  return {
    text,
    issue: { title, body },
  };
}

module.exports = { buildDiagnostics, cloudOf, harvestNames };
