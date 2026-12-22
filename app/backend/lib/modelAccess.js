// REQ-405: before a run starts, the identity the run uses (the App's service principal, REQ-418) must be
// able to query a chat model. The candidates are the agent's roster order (lib/modelRoster.js), at most the roster's size, each probed
// with one one-word chat call. Any answer passes. A Permission Required entry needs a refusal (HTTP 403) from every probed candidate
// and nothing else: an error that is not a refusal means the check could not tell, so the launch is not blocked.
const { rosterOrder } = require('./modelRoster');
const { permissionRequired } = require('./permissions');
const { chatEndpoints } = require('./appFeedback');

// The agent's roster holds at most six models (TECHNICAL_CONTEXT roster size); probing stops at the first answer.
const CANDIDATE_LIMIT = 6;
const PROBE = { messages: [{ role: 'user', content: 'Reply with the single word OK.' }], max_tokens: 4 };

// The grant a model service is queried with, in every message that names it.
const SERVICE_USAGE = 'with USE CATALOG on system and USE SCHEMA on system.ai';

const grantCommand = (id, principal) => `databricks api patch /api/2.0/permissions/serving-endpoints/${id} --json '{"access_control_list":[{"service_principal_name":"${principal}","permission_level":"CAN_QUERY"}]}'`;

// A workspace endpoint has an id and an ACL. A pay-per-token foundation endpoint (databricks-<model>) has no id; its query access is
// EXECUTE on the Unity Gateway model service system.ai.<model> (account users hold it by default). Mirrors system_model_service in the installer.
const FOUNDATION_PREFIX = 'databricks-';
const systemModelService = (name) => (name.startsWith(FOUNDATION_PREFIX) && name.length > FOUNDATION_PREFIX.length ? `system.ai.${name.slice(FOUNDATION_PREFIX.length)}` : '');
const serviceGrantCommand = (service, principal) => `databricks grants update model_service ${service} --json '{"changes":[{"principal":"${principal}","add":["EXECUTE"]}]}'`;

// REQ-422: a model service is queried by EXECUTE on it plus USE CATALOG on system and USE SCHEMA on system.ai (docs: migrate-to-unity-gateway).
const usageGrants = (principal) => [
  `GRANT USE CATALOG ON CATALOG system TO \`${principal}\`;`, // PERMISSION_DIALOG
  `GRANT USE SCHEMA ON SCHEMA system.ai TO \`${principal}\`;`, // PERMISSION_DIALOG
];

function denialSteps(endpoint, principal) {
  if (endpoint.id) {
    return [`In Databricks, open serving endpoint ${endpoint.name} > Permissions, and add ${principal} with Can query`, grantCommand(endpoint.id, principal)];
  }
  const service = systemModelService(endpoint.name);
  if (!service) return [`In Databricks, ask a workspace admin to give ${principal} Can query on ${endpoint.name}`];
  return [
    `In AI Gateway, open model service ${service} > Permissions, and add ${principal} with Can execute`,
    serviceGrantCommand(service, principal),
    ...usageGrants(principal),
  ];
}

// The Unity Gateway chat route answers a model service by its three-level name (docs: migrate-to-unity-gateway).
const GATEWAY_CHAT = '/ai-gateway/mlflow/v1/chat/completions';
// The refusal Unity Gateway enforcement gives a pay-per-token endpoint. Matched on both phrases, never on PERMISSION_DENIED alone.
const enforcementRefusal = (data) => {
  const text = `${(data && (data.message || data.error)) || ''}`;
  return /is disabled for this workspace/i.test(text) && /unity gateway/i.test(text);
};

// One chat call to a Databricks-hosted model. Under enforcement the databricks- name is refused, so the call is retried on its
// model service through the Unity Gateway chat route. Any other answer is returned as it is.
// Returns the response and whether the direct call was the enforcement refusal (the route that works is then the model service).
async function viaModelService(call, name, body) {
  const direct = await call('POST', `/serving-endpoints/${encodeURIComponent(name)}/invocations`, body);
  const service = systemModelService(name);
  const enforced = direct.status === 403 && Boolean(service) && enforcementRefusal(direct.data);
  if (!enforced) return { response: direct, enforced: false };
  return { response: await call('POST', GATEWAY_CHAT, { ...body, model: service }), enforced: true };
}

// REQ-475: a name that starts with system.ai. is a Unity Gateway model service; it has no serving endpoint, so it is called on the gateway chat route.
const GATEWAY_MODEL_PREFIX = 'system.ai.';

async function invokeChatModel(call, name, body) {
  if (name.startsWith(GATEWAY_MODEL_PREFIX)) return call('POST', GATEWAY_CHAT, { ...body, model: name });
  return (await viaModelService(call, name, body)).response;
}

// REQ-475: the chat models the App itself calls (value plan, anchor, review, vibe draft, describe value), in the order to try.
// The ready chat serving endpoints come first (appFeedback.chatEndpoints, the one filter). When there are none, or the list is not readable,
// the Unity Gateway's system.ai models follow: the Anthropic route (data[].id) and the Codex route (models[].slug), claude-sonnet first
// (newest first), then claude-haiku, claude-opus, then the others. Ids with an anthropic-aigw- prefix are not model services and are skipped.
// Returns { names, via, listed, reason }: `listed` is the serving-endpoints answer, `reason` says why `names` is empty after the gateway was read.
const GATEWAY_ANTHROPIC_MODELS = '/ai-gateway/anthropic/v1/models';
const GATEWAY_FAMILIES = ['claude-sonnet', 'claude-haiku', 'claude-opus'];
const gatewayRank = (id) => {
  const i = GATEWAY_FAMILIES.findIndex((f) => id.startsWith(`${GATEWAY_MODEL_PREFIX}${f}`));
  return i < 0 ? GATEWAY_FAMILIES.length : i;
};
const versionOf = (id) => (id.match(/\d+/g) || []).map(Number);
const newerFirst = (a, b) => {
  const [x, y] = [versionOf(a), versionOf(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) if ((y[i] || 0) !== (x[i] || 0)) return (y[i] || 0) - (x[i] || 0);
  return 0;
};
const NO_MODEL_REASON = 'No chat model is ready in this workspace, as a serving endpoint or through the AI Gateway.';

async function gatewayModels(call) {
  const ids = [];
  let refused = false;
  for (const [path, pick] of [[GATEWAY_ANTHROPIC_MODELS, (d) => (d.data || []).map((m) => m && m.id)], [GATEWAY_MODELS, (d) => (d.models || []).map((m) => m && m.slug)]]) {
    const got = await call('GET', path);
    if (got.ok) ids.push(...pick(got.data || {}));
    else if (got.status === 403) refused = true;
  }
  const names = [...new Set(ids.filter((id) => typeof id === 'string' && id.startsWith(GATEWAY_MODEL_PREFIX)))];
  const ranked = names.map((id, i) => ({ id, i, rank: gatewayRank(id) }))
    .sort((a, b) => a.rank - b.rank || (a.rank < GATEWAY_FAMILIES.length ? newerFirst(a.id, b.id) : 0) || a.i - b.i);
  return { names: ranked.map((r) => r.id), refused };
}

// REQ-803 R5b: the classify step ranks the ready chat endpoints by the model each one SERVES (config.served_entities, never its name):
// a small fast family first, in list order; every other endpoint keeps today's order. Reasoning families get reasoning_effort "low".
const FAST_MODELS = [/haiku/i, /(^|[-_.])mini([-_.]|$)/i, /flash/i];
const REASONING_MODELS = [/gpt-[\w.-]*astra/i, /(^|[^a-z])o\d([-_.]|$)/i, /thinking/i];
const servedOf = (e) => ((e && e.config && e.config.served_entities) || []).map((s) => [s.entity_name, s.foundation_model && s.foundation_model.name, s.external_model && s.external_model.name].filter(Boolean).join(' ')).join(' ');
const NO_EFFORT = new Set();

async function appChatModels(call, spec, opts = {}) {
  const listed = await call('GET', '/api/2.0/serving-endpoints');
  const raw = listed.ok ? ((listed.data && listed.data.endpoints) || []) : [];
  const served = Object.fromEntries(raw.filter((e) => e && e.name).map((e) => [e.name, servedOf(e)]));
  let endpoints = chatEndpoints(spec, raw.map((e) => ({ name: e.name, state: e.state, task: e.task })));
  if (opts.fast) endpoints = [...endpoints.filter((n) => FAST_MODELS.some((r) => r.test(served[n]))), ...endpoints.filter((n) => !FAST_MODELS.some((r) => r.test(served[n])))];
  if (endpoints.length) return { names: endpoints, via: 'endpoint', listed, reason: '', served };
  const gateway = await gatewayModels(call);
  if (gateway.names.length) return { names: gateway.names, via: 'gateway', listed, reason: '' };
  const reason = gateway.refused ? `The AI Gateway refused the list of models. Grant EXECUTE on the system.ai model service ${SERVICE_USAGE}.` : NO_MODEL_REASON;
  return { names: [], via: '', listed, reason };
}

// REQ-424: the admin steps a blocked setup prints, in plain words. The installer prints the steps the App records, the Start page shows
// them as the notes of the Permission Required entry, and test/support/modelAccessWorlds.json holds the one expected text.
const MODEL_STOP_STEPS = {
  none: ['Serve a chat model the App can use: a Databricks-hosted model, a provisioned throughput endpoint, or a Unity Gateway route.',
    `Then grant <principal> CAN_QUERY on that endpoint, or EXECUTE on its system.ai model service ${SERVICE_USAGE}.`],
  denied: [`Grant <principal> CAN_QUERY on the chat model endpoints in Serving, or EXECUTE on their system.ai model services ${SERVICE_USAGE}.`],
};
const stopSteps = (setup, principal) => (MODEL_STOP_STEPS[setup] || []).map((step) => step.replace('<principal>', principal || '<principal>'));

// The one route the installer reads after deploy for what the App's own model check found (the record is under `field`).
const MODEL_CHECK_ROUTE = { path: '/api/defaults', field: 'modelAccess' };

function permissionFor(principal, denied, enforced, setup) {
  if (denied.length) {
    const names = denied.map((e) => e.name).join(', ');
    const steps = denied.flatMap((e) => denialSteps(e, principal));
    if (enforced.length) {
      const services = enforced.map((e) => systemModelService(e.name)).join(', ');
      return permissionRequired({
        steps,
        instructions: stopSteps(setup, principal),
        principal,
        why: `Unity Gateway is enforced on this workspace, so the pay-per-token endpoint ${names} is disabled and cannot be called. `
          + `go/inspire calls the model service ${services} instead, and ${principal} needs EXECUTE on it, plus USE CATALOG on system and USE SCHEMA on system.ai.`,
      });
    }
    return permissionRequired({ steps, instructions: stopSteps(setup, principal), principal, why: `go/inspire runs the chat model ${names} as ${principal}, and that identity cannot query it yet.` });
  }
  return permissionRequired({
    steps: [`In Databricks, open Serving, pick a chat model you can use, open its Permissions, and add ${principal} with Can query`],
    instructions: stopSteps(setup, principal),
    principal,
    why: `go/inspire runs a chat model as ${principal}, and no chat model is visible to that identity, so it cannot query one yet.`,
  });
}

// The Unity Gateway serves models the agent can also pick (the roster includes its routes). A gateway that lists a model means the
// run is not blocked by the serving endpoints alone.
const GATEWAY_MODELS = '/ai-gateway/codex/v1/models';
// D-INSTALL-2A: each model the Unity Gateway lists (Codex route: models[].slug; Anthropic route: data[].id) gets a live chat call on the
// route and name the run uses (invokeChatModel, the agent's _llm_chat_route). Returns the first that answers, the refused and the inconclusive.
async function gatewayProbe(call) {
  const listed = await call('GET', GATEWAY_MODELS);
  if (!listed.ok) return { slug: '', status: listed.status, refused: [], inconclusive: [] };
  const rows = [...(listed.data.models || []), ...(listed.data.data || [])];
  const slugs = [...new Set(rows.map((m) => m && String(m.slug || m.id || '')).filter(Boolean))].slice(0, CANDIDATE_LIMIT);
  const refused = [];
  const inconclusive = [];
  for (const slug of slugs) {
    const answer = await invokeChatModel(call, slug, PROBE);
    if (answer.ok) return { slug, status: listed.status, refused, inconclusive };
    if (answer.status === 403) refused.push(slug);
    else inconclusive.push({ name: slug, status: answer.status });
  }
  return { slug: '', status: listed.status, refused, inconclusive };
}

// `call(method, path, body)` resolves to { ok, status, data }, the shape jsonOf gives. Returns null when the run may start.
// One candidate: confirmed (with the name the run would call), a refusal (denied, and whether it was the enforcement refusal), or inconclusive.
async function probeCandidate(call, endpoint) {
  const { response, enforced } = await viaModelService(call, endpoint.name, PROBE);
  if (response.ok) return { usable: true, enforced, callable: enforced ? systemModelService(endpoint.name) : endpoint.name };
  if (response.status !== 403) return { inconclusive: true, status: response.status };
  return { denied: true, enforced };
}

// What the run would call and whether the run is blocked. The name is the first confirmed one, in roster order (system.ai first).
// setup is the label the install prints: legacy (the databricks- endpoint answers), enforced (only its system.ai model service answers),
// gateway-only, none, denied, rate limit, or unknown. limited names the models that answered a rate limit.
async function planModelAccess({ call, principal }) {
  const open = (setup, limited = []) => ({ blocked: false, callable: null, permission: null, setup, limited });
  const listed = await call('GET', '/api/2.0/serving-endpoints');
  if (!listed.ok && listed.status !== 403) return open(listed.status === 429 ? 'rate limit' : 'unknown');
  const endpoints = listed.ok ? listed.data.endpoints || [] : [];
  const byName = new Map(endpoints.filter((e) => e && e.name).map((e) => [e.name, e]));
  const candidates = rosterOrder(endpoints).slice(0, CANDIDATE_LIMIT).map((name) => byName.get(name));
  const denied = [];
  const enforced = [];
  const inconclusive = [];
  for (const endpoint of candidates) {
    const result = await probeCandidate(call, endpoint);
    if (result.usable) return { blocked: false, callable: result.callable, permission: null, setup: result.enforced ? 'enforced' : 'legacy', limited: [] };
    if (result.denied) {
      denied.push(endpoint);
      if (result.enforced) enforced.push(endpoint);
    } else inconclusive.push({ name: endpoint.name, status: result.status });
  }
  if (inconclusive.length) {
    const limited = inconclusive.filter((r) => r.status === 429).map((r) => r.name);
    return open(limited.length ? 'rate limit' : 'unknown', limited);
  }
  const gateway = await gatewayProbe(call);
  if (gateway.slug) return { blocked: false, callable: gateway.slug, permission: null, setup: 'gateway-only', limited: [] };
  if (gateway.status === 429) return open('rate limit');
  if (gateway.inconclusive.length) {
    const limited = gateway.inconclusive.filter((r) => r.status === 429).map((r) => r.name);
    return open(limited.length ? 'rate limit' : 'unknown', limited);
  }
  const setup = listed.status === 403 || gateway.status === 403 || denied.length || gateway.refused.length ? 'denied' : 'none';
  return { blocked: true, callable: null, permission: permissionFor(principal, denied, enforced, setup), setup, limited: [] };
}

// The record the App keeps of its own check and serves on MODEL_CHECK_ROUTE: what the installer reads after deploy.
function selfCheckRecord(plan, principal) {
  return {
    state: 'checked',
    blocked: plan.blocked,
    callable: plan.callable,
    setup: plan.setup,
    steps: plan.blocked ? stopSteps(plan.setup, principal) : [],
    limited: plan.limited || [],
    principal: principal || '',
    checkedAt: new Date().toISOString(),
  };
}

// REQ-597 L1-2: ok true (a model answers), false (no model the identity may call), null (the probe threw or was inconclusive: could not check, never a pass).
async function modelCheck(args) {
  try {
    const plan = await planModelAccess(args);
    const ok = plan.blocked ? false : (plan.setup === 'unknown' || plan.setup === 'rate limit' ? null : true);
    return { ok, plan, text: ok === false ? 'go/inspire cannot call any chat model: a metastore admin grants EXECUTE on the model to the App SP.' : '' };
  } catch (err) {
    return { ok: null, plan: null, text: '', why: String((err && err.message) || err) };
  }
}

async function modelAccessPermission(args) {
  return (await planModelAccess(args)).permission;
}

// One chat call to `name`; a reasoning-family model gets reasoning_effort "low" unless it refused the field before. A 400 naming the field is retried once without it.
async function invokeWithEffort(call, name, served, body) {
  if (!REASONING_MODELS.some((r) => r.test(served || '')) || NO_EFFORT.has(name)) return invokeChatModel(call, name, body);
  const got = await invokeChatModel(call, name, { ...body, reasoning_effort: 'low' });
  if (got.status !== 400 || !/reasoning_effort/.test(JSON.stringify(got.data || got.error || ''))) return got;
  NO_EFFORT.add(name);
  return invokeChatModel(call, name, body);
}

// The first chat model the App can call, at most `tries` tried in order. { endpoint, got } or { reason }. opts.fast: the classify ranking.
async function chatByRank(call, messages, maxTokens, tries, opts = {}) {
  const { names, listed, reason, served = {} } = opts.list || await appChatModels(call, {}, opts);
  if (!names.length) return { reason: listed.ok ? reason : `The list of model endpoints answered HTTP ${listed.status || 'error'}.` };
  let first = '';
  for (const name of names.slice(0, tries)) {
    const body = { messages, max_tokens: maxTokens };
    const tried = opts.fast ? await invokeWithEffort(call, name, served[name] || name, body) : await invokeChatModel(call, name, body);
    if (tried.ok) return { endpoint: name, got: tried };
    first = first || `${name} answered HTTP ${tried.status || 'error'}.`;
  }
  return { reason: first };
}

module.exports = { chatByRank, invokeWithEffort, FAST_MODELS, REASONING_MODELS, modelCheck, gatewayModels, modelAccessPermission, planModelAccess, selfCheckRecord, MODEL_CHECK_ROUTE, MODEL_STOP_STEPS, invokeChatModel, appChatModels, systemModelService, CANDIDATE_LIMIT, GATEWAY_CHAT };
