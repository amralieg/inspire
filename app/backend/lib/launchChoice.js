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
const TEMPLATE = /\{\{[^}]*\}\}/;

function inspireTaskOf(run) {
  const tasks = (Array.isArray(run?.tasks) ? run.tasks : []).filter((t) => t && t.notebook_task && t.notebook_task.notebook_path);
  return tasks.find((t) => INSPIRE_TASK_KEYS.includes(t.task_key)) || tasks[0];
}

const sourceSessionOf = (run) => str(inspireTaskOf(run)?.notebook_task?.base_parameters?.['14_session_id']);

const TASK_VALUE = /\{\{\s*tasks\.([^.}\s]+)\.values\.([^}\s]+)\s*\}\}/g;

function templateParamsOf(run) {
  const task = inspireTaskOf(run);
  const base = task?.notebook_task?.base_parameters;
  const resolved = task?.resolved_values?.notebook_task?.base_parameters;
  const params = base && typeof base === 'object' && !Array.isArray(base) ? { ...base, ...(resolved && typeof resolved === 'object' ? resolved : {}) } : {};
  return Object.values(params).map(String).filter((v) => TEMPLATE.test(v));
}

function referencedTasksOf(run) {
  const keys = new Set();
  for (const v of templateParamsOf(run)) for (const m of v.matchAll(TASK_VALUE)) keys.add(m[1]);
  return [...keys];
}

function fillTemplates(params, taskValues) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    out[k] = typeof v === 'string' ? v.replace(TASK_VALUE, (whole, t, key) => (taskValues?.[t] && Object.hasOwn(taskValues[t], key) ? str(taskValues[t][key]) : whole)) : v;
  }
  return out;
}

function runAgainOf(run, runId, sessionId, taskValues) {
  const label = `Run ${str(runId)}`;
  const life = str(run?.state?.life_cycle_state);
  if (!RUN_ENDED.includes(life)) return { problem: `${label} has not ended yet, so it cannot run again; wait for it to end or cancel it` };
  if (str(run?.state?.result_state) === 'SUCCESS') return { problem: `${label} ended well, so there is nothing to run again; start a new run from Start instead` };
  const task = inspireTaskOf(run);
  if (!task) return { problem: `${label} names no notebook, so go/inspire cannot tell what to run again; start a new run from Start instead` };
  const base = task.notebook_task.base_parameters;
  const resolved = task.resolved_values?.notebook_task?.base_parameters;
  const merged = base && typeof base === 'object' && !Array.isArray(base) ? { ...base, ...(resolved && typeof resolved === 'object' ? resolved : {}) } : {};
  const params = taskValues ? fillTemplates(merged, taskValues) : merged;
  if (Object.values(params).some((v) => TEMPLATE.test(String(v)))) return { problem: `${label} holds settings that Databricks never resolved, so go/inspire cannot run it again; start a new run from Start instead` };
  if (!str(params['00_business_name'])) return { problem: `${label} has no business name in its settings, so go/inspire cannot run it again; start a new run from Start instead` };
  return { params: { ...params, '14_session_id': str(sessionId) }, notebook_path: str(task.notebook_task.notebook_path), cluster_id: str(task.existing_cluster_id) };
}

module.exports = { LAUNCH_OPERATIONS, IMPLEMENT_ONLY_PARAMS, ownLaunch, launchParamsProblem, sessionLaunchProblem, runAgainOf, referencedTasksOf, sourceSessionOf };
