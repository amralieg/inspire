const RP = require('./routePolicy');

const LAUNCH_OPERATIONS = ['Discover Use Cases', 'Match Use Cases'];
// REQ-578: Generate Use Cases is retired as a launch operation. launchParamsProblem lets it through so the job parameter check refuses it with a 400 that names it.
const RETIRED_OPERATIONS = ['Generate Use Cases'];
const IMPLEMENT_ONLY_PARAMS = ['inspire_implement_use_case', 'inspire_implement_spec_version', 'inspire_implement_run_id'];
const str = (v) => (v == null ? '' : String(v).trim());

function ownLaunch({ notebookPath, clusterId }, { notebooks = [], clusters = [], chooses = false } = {}) {
  const asked = str(notebookPath);
  const cluster = str(clusterId);
  if (chooses) return { notebookPath: asked, clusterId: cluster, warnings: [] };
  const own = notebooks.map(RP.canonicalPath).filter(Boolean);
  const notebookOk = !asked || own.includes(RP.canonicalPath(asked));
  const clusterOk = !cluster || clusters.map(str).filter(Boolean).includes(cluster);
  return {
    notebookPath: notebookOk ? asked : '',
    clusterId: clusterOk ? cluster : '',
    warnings: [
      ...(notebookOk ? [] : [`go/inspire ran its own agent notebook, not ${asked}, because only an App manager can run another notebook as the App`]),
      ...(clusterOk ? [] : [`go/inspire ran on serverless compute, not cluster ${cluster}, because only an App manager can pick a cluster for a run that runs as the App`]),
    ],
  };
}

function launchParamsProblem(params) {
  const values = params && typeof params === 'object' ? params : {};
  const operation = str(values['15_operation']);
  if (operation && !LAUNCH_OPERATIONS.includes(operation) && !RETIRED_OPERATIONS.includes(operation)) {
    return `Launch starts ${LAUNCH_OPERATIONS.join(' or ')} only; ${operation} starts from the Build page, which checks who owns the use case`;
  }
  const named = IMPLEMENT_ONLY_PARAMS.filter((key) => str(values[key]));
  if (named.length) return `Launch does not build a use case, so it takes no ${named.join(', ')}; build it from the Build page, which checks who owns it`;
  return '';
}

function sessionLaunchProblem(sessionId, { fresh, launcher, person, manager }) {
  if (!str(sessionId) || fresh || manager) return '';
  if (launcher && launcher === str(person).toLowerCase()) return '';
  const known = launcher ? `${launcher} launched it` : 'go/inspire has no record of who launched it';
  return `Session ${str(sessionId)} already exists and ${known}, so only they or an App manager can run it again; launch a new session instead`;
}

const RUN_ENDED = ['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED'];

const INSPIRE_TASK_KEYS = ['inspire_notebook', 'inspire_discovery'];
const TEMPLATE = /\{\{tasks\.([^.}]+)\.values\.([^}]+)\}\}/g;
const GENERATE_PARAM_OF = { display_name: 'business_name', user_description: 'user_description' };

function inspireTaskOf(run) {
  const tasks = (Array.isArray(run?.tasks) ? run.tasks : []).filter((t) => t && t.notebook_task && t.notebook_task.notebook_path);
  return tasks.find((t) => INSPIRE_TASK_KEYS.includes(t.task_key)) || tasks[0];
}

function templateTaskRunIds(run) {
  const task = inspireTaskOf(run);
  const found = new Set(Object.values(task?.notebook_task?.base_parameters || {}).flatMap((v) => [...String(v).matchAll(TEMPLATE)].map((m) => m[1])));
  return (Array.isArray(run?.tasks) ? run.tasks : []).filter((t) => t && found.has(t.task_key) && t.run_id != null).map((t) => ({ task_key: t.task_key, run_id: t.run_id }));
}

function resolveTemplates(params, run, outputs) {
  const tasks = Array.isArray(run?.tasks) ? run.tasks : [];
  const valueOf = (key, name) => {
    const out = outputs && outputs[key] && outputs[key][name];
    if (out != null && str(out)) return String(out);
    const base = tasks.find((t) => t && t.task_key === key)?.notebook_task?.base_parameters || {};
    return str(base[GENERATE_PARAM_OF[name]]);
  };
  return Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === 'string' ? v.replace(TEMPLATE, (_, key, name) => valueOf(key, name)) : v]));
}

const sourceSessionOf = (run) => str(inspireTaskOf(run)?.notebook_task?.base_parameters?.['14_session_id']);

function runAgainOf(run, runId, sessionId, outputs = {}) {
  const label = `Run ${str(runId)}`;
  const life = str(run?.state?.life_cycle_state);
  if (!RUN_ENDED.includes(life)) return { problem: `${label} has not ended yet, so it cannot run again; wait for it to end or cancel it` };
  if (str(run?.state?.result_state) === 'SUCCESS') return { problem: `${label} ended well, so there is nothing to run again; start a new run from Start instead` };
  const task = inspireTaskOf(run);
  if (!task) return { problem: `${label} names no notebook, so go/inspire cannot tell what to run again; start a new run from Start instead` };
  const base = task.notebook_task.base_parameters;
  const params = base && typeof base === 'object' && !Array.isArray(base) ? resolveTemplates(base, run, outputs) : {};
  if (!str(params['00_business_name'])) return { problem: `${label} has no business name in its settings, so go/inspire cannot run it again; start a new run from Start instead` };
  return { params: { ...params, '14_session_id': str(sessionId) }, notebook_path: str(task.notebook_task.notebook_path), cluster_id: str(task.existing_cluster_id) };
}

module.exports = { LAUNCH_OPERATIONS, IMPLEMENT_ONLY_PARAMS, ownLaunch, launchParamsProblem, sessionLaunchProblem, runAgainOf, templateTaskRunIds, sourceSessionOf };
