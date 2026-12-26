const { joinSentences } = require('./sentences');
const { parseExactJson } = require('./exactJson');
const { parseStrategicContext, validateStrategy } = require('../../frontend/src/lib/strategyContext.js');
const { scopesFromObject, serializeTableScopes, scopeKeyOf } = require('../../frontend/src/lib/tableScope.js');
const { relationshipsFromObject } = require('../../frontend/src/lib/tableRelationships.js');
const { quoted } = require('./launchLedger');
const { valueTagParts } = require('./runValueTags');

const INSPIRE_AGENT_VERSION = 'v1.6.2';
/** The release a person sees: the installer stamps INSPIRE_RELEASE_TAG (e.g. v1.5.3-rc.2) into app.yaml; the package version is the fallback. */
const INSPIRE_RELEASE_TAG_PATTERN = /^v\d\.\d\.\d(-rc\.\d)?$/;
function inspireReleaseLabel(env = process.env) {
  const tag = String(env.INSPIRE_RELEASE_TAG || '').trim();
  return INSPIRE_RELEASE_TAG_PATTERN.test(tag) ? tag : INSPIRE_AGENT_VERSION;
}
const INSPIRE_LEGACY_RELEASE_TAG_PATTERN = /^v\d\.\d\.\d(-rc\.(\d|10|11))?$/;
function inspireReleaseDisplayLabel(env = process.env) {
  const tag = String(env.INSPIRE_RELEASE_TAG || '').trim();
  return INSPIRE_LEGACY_RELEASE_TAG_PATTERN.test(tag) ? tag : inspireReleaseLabel(env);
}
const INSPIRE_ENVIRONMENT_KEY = 'Default';
const INSPIRE_ENVIRONMENT_VERSION = '4';

/** Notebook widget keys for dbx_inspire_ai_agent job base_parameters (v1.3.0). */
const INSPIRE_NOTEBOOK_WIDGET_KEYS = [
  '15_operation',
  '00_business_name',
  '01_uc_metadata',
  '02_inspire_database',
  '03_discovery_type',
  '04_table_election',
  '05_use_cases_quality',
  '06_business_domains',
  '07_business_priorities',
  '08_generation_instructions',
  '10_strategic_context',
  '11_generation_path',
  '12_documents_languages',
  '13_generate_genie_code_for',
  '14_session_id',
  '17_table_scope',
  '18_table_relationships',
  '19_match_phase',
  'currency',
  'currency_rates',
  'currency_default',
  '16_best_of_best_count',
  'inspire_implement_use_case',
  'inspire_implement_spec_version',
];

const IMPLEMENT_RUN_ID_PARAM = 'inspire_implement_run_id';
const IMPLEMENT_INSPIRE_CLIENT_PARAM = 'inspire_app_client_id';
// REQ-113: '1' tells the notebook the job runs as the signed-in person, so it grants the App's principal nothing.
// REQ-593d/593e: 20_readable_tables is job-only too: the launch computes it for each run, so it is no advanced widget and a forked run never copies it.
const READABLE_TABLES_PARAM = '20_readable_tables';
// REQ-593a (C47-S01): 21_metadata_snapshot is the path of the metadata the App read as the person at launch; job-only like 20_readable_tables.
const METADATA_SNAPSHOT_PARAM = '21_metadata_snapshot';
const GENERATED_SNAPSHOT = 'generated-by-this-run';
const INSPIRE_JOB_ONLY_PARAM_KEYS = [IMPLEMENT_RUN_ID_PARAM, IMPLEMENT_INSPIRE_CLIENT_PARAM, READABLE_TABLES_PARAM, METADATA_SNAPSHOT_PARAM];
const INSPIRE_ASSETS_PARAM = 'inspire_assets_path';
const INSPIRE_TEST_TAG = 'dbx_inspire_ai_test';

const USE_CASES_QUALITY_VALID = ['Good', 'High', 'Ultra High'];
const USE_CASES_QUALITY_DEFAULT = 'Good';

const {
  DISCOVERY_TYPE_VALID,
  DISCOVERY_TYPE_DEFAULT,
  DISCOVERY_TYPE_ALIASES,
  discoveryTypeOf,
} = require('../../frontend/src/lib/discoveryType.js');

const GENIE_CODE_DEFAULT_COUNT = '0';

const STRATEGIC_CONTEXT_MAX_BYTES = 900000;

const BEST_OF_BEST_MAX_COUNT = 100;
const BEST_OF_BEST_DEFAULT_COUNT = 20;

/** Legacy widget labels → v1.2.0 canonical modes (matches notebook USE_CASES_QUALITY_ALIASES). */
const USE_CASES_QUALITY_ALIASES = {
  'Coverage Mode (All)': 'Good',
  Balanced: 'Good',
  'Good Quality': 'Good',
  'High Quality': 'Good',
  'Strict Quality': 'High',
  'Very High Quality': 'High',
  Good: 'Good',
  High: 'High',
  'Ultra High': 'Ultra High',
};

function paramError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function normalizeUseCasesQualityParams(params) {
  const uq = String(params['05_use_cases_quality'] || '').trim();
  if (!uq) {
    params['05_use_cases_quality'] = USE_CASES_QUALITY_DEFAULT;
    return params;
  }
  const folded = uq.toLowerCase();
  for (const mode of USE_CASES_QUALITY_VALID) {
    if (mode.toLowerCase() === folded) {
      params['05_use_cases_quality'] = mode;
      return params;
    }
  }
  for (const [legacy, mode] of Object.entries(USE_CASES_QUALITY_ALIASES)) {
    if (legacy.toLowerCase() === folded) {
      params['05_use_cases_quality'] = mode;
      return params;
    }
  }
  params['05_use_cases_quality'] = USE_CASES_QUALITY_DEFAULT;
  return params;
}

function normalizeDiscoveryTypeParams(params) {
  const raw = String(params['03_discovery_type'] ?? '').trim();
  if (!raw) {
    params['03_discovery_type'] = DISCOVERY_TYPE_DEFAULT;
    return params;
  }
  const mode = discoveryTypeOf(raw);
  if (!mode) {
    throw paramError(
      `Discovery Type "${raw}" is not supported. Valid options: ${DISCOVERY_TYPE_VALID.join(', ')}. ` +
        `Accepted legacy labels: ${Object.keys(DISCOVERY_TYPE_ALIASES).join(', ')}.`,
    );
  }
  params['03_discovery_type'] = mode;
  return params;
}

function validateStrategicContextParams(params) {
  const text = String(params['10_strategic_context'] ?? '').trim();
  const size = Buffer.byteLength(text, 'utf8');
  if (size > STRATEGIC_CONTEXT_MAX_BYTES) {
    throw paramError(
      `Strategic Context is ${size} bytes; the limit is ${STRATEGIC_CONTEXT_MAX_BYTES}. ` +
        'Store a larger strategy in a Workspace or Volumes file and pass its path instead.',
    );
  }
  const parsed = parseStrategicContext(text);
  if (parsed.error) {
    throw paramError('Strategic Context must be a strategy object or the path of a Workspace or Volumes file that holds one.');
  }
  const problems = parsed.mode === 'tree' ? validateStrategy(parsed.model) : [];
  if (problems.length) throw paramError(`Strategic Context: ${joinSentences(...problems)}`);
  params['10_strategic_context'] = text;
  return params;
}

function validateBestOfBestCountParams(params) {
  const text = String(params['16_best_of_best_count'] ?? '').trim();
  if (text && (!/^\d{1,3}$/.test(text) || Number(text) > BEST_OF_BEST_MAX_COUNT)) {
    throw paramError(
      `Best of Best Count "${text}" is not supported. Use a whole number from 0 to ${BEST_OF_BEST_MAX_COUNT}, ` +
        `or leave it empty for ${BEST_OF_BEST_DEFAULT_COUNT}.`,
    );
  }
  params['16_best_of_best_count'] = text;
  return params;
}

function parseTableScopeText(text) {
  const source = String(text ?? '').trim();
  if (!source) return { scopes: {}, problems: [] };
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch {
    return { scopes: {}, problems: ['The table scope is not valid JSON.'] };
  }
  return scopesFromObject(parsed);
}

/** REQ-389: the build reads the scope the person chose on the Data step. No choice (dataSpec.table_scope absent) keeps the Discover
 * run's scope; an empty choice takes every row filter off, so the build reads whole tables. */
function withChosenTableScope(params, dataSpec) {
  const chosen = dataSpec && dataSpec.table_scope;
  if (!chosen) return params;
  const { label } = parseTableScopeText(params['17_table_scope']);
  const text = serializeTableScopes(chosen, Object.keys(chosen), label || '');
  const next = { ...params };
  if (text) next['17_table_scope'] = text;
  else delete next['17_table_scope'];
  return next;
}

/** REQ-171: one planned run of a wizard launch reads only its own tables. The launch carries the whole Table Scope; the run keeps the scope
 * entries of the tables its picks read (and the use case label), so a filter on another run's table never refuses this run. */
function narrowTableScopeToPicks(params, picks = params['01_uc_metadata']) {
  const { scopes, label } = parseTableScopeText(params['17_table_scope']);
  const own = Object.fromEntries(Object.entries(scopes).filter(([table]) => tableIsPicked(table, picks)));
  const text = serializeTableScopes(own, Object.keys(own), label || '');
  if (text) params['17_table_scope'] = text;
  else delete params['17_table_scope'];
  return params;
}

/** REQ-593d/593e: the tables the signed-in person can read (listed and probed with their token at launch), handed to the job so the App's
 * principal profiles only those. The launch refuses a scope with an unreadable table, so this is the whole scope; the App never sets it from
 * the client. A long list spills with the other large params (spillLargeParams). */
function withReadableTables(params, tables) {
  delete params[READABLE_TABLES_PARAM];
  const names = [...new Set((tables || []).map((t) => String(t).replace(/`/g, '').trim().toLowerCase()).filter(Boolean))].sort();
  if (names.length) params[READABLE_TABLES_PARAM] = JSON.stringify(names);
  return params;
}

/** REQ-025/REQ-097: the App's own principal id goes to every Discover job, so the run grants it CAN MANAGE on the run folder it makes and the App
 * can always save the strategy document there. A client value never survives; an empty id leaves the param unset. */
function withAppPrincipal(params, clientId) {
  delete params[IMPLEMENT_INSPIRE_CLIENT_PARAM];
  const id = String(clientId || '').trim();
  if (id) params[IMPLEMENT_INSPIRE_CLIENT_PARAM] = id;
  return params;
}

/** REQ-593a: the snapshot path the launch wrote; a client value never survives, and an empty path leaves the param unset. */
function withMetadataSnapshot(params, path) {
  delete params[METADATA_SNAPSHOT_PARAM];
  if (path) params[METADATA_SNAPSHOT_PARAM] = String(path);
  return params;
}

/** REQ-389: the Table Scope a wizard preview reads through. Absent or empty keeps the Discover run's scope; a scope (text or object)
 * replaces it, and {} reads whole tables. */
function previewScopesOf(asked, carried) {
  if (asked === undefined || asked === null || asked === '') return carried;
  let value = asked;
  if (typeof asked === 'string') {
    try {
      value = parseExactJson(asked);
    } catch {
      throw paramError('The table scope is not valid JSON.');
    }
  }
  const { scopes, problems } = scopesFromObject(value);
  if (problems.length) throw paramError(`Table scope: ${joinSentences(...problems)}`);
  return scopes;
}

function validateTableScopeParams(params, picks = params['01_uc_metadata']) {
  const { scopes, problems, label } = parseTableScopeText(params['17_table_scope']);
  if (problems.length) throw paramError(`Table scope: ${joinSentences(...problems)}`);
  const uncovered = Object.keys(scopes).filter((table) => !tableIsPicked(table, picks));
  if (uncovered.length) {
    throw paramError(`Table scope names ${uncovered.join(', ')}, which ${uncovered.length === 1 ? 'is' : 'are'} not picked under Unity Catalog Metadata.`);
  }
  const text = serializeTableScopes(scopes, Object.keys(scopes), label);
  if (text) params['17_table_scope'] = text;
  else delete params['17_table_scope'];
  return params;
}

/** REQ-373: the joins the person drew (18_table_relationships). A join is refused when malformed; a join whose table the picks do not read is dropped, as a scope is (REQ-242). */
function validateRelationshipParams(params, picks = params['01_uc_metadata']) {
  const source = String(params['18_table_relationships'] ?? '').trim();
  if (!source) {
    delete params['18_table_relationships'];
    return params;
  }
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw paramError('Table relationships: the relationships are not valid JSON.');
  }
  const { relations, problems } = relationshipsFromObject(parsed);
  if (problems.length) throw paramError(`Table relationships: ${problems.join(' ')}`);
  const covered = relations.filter((r) => tableIsPicked(r.from.table, picks) && tableIsPicked(r.to.table, picks));
  if (covered.length) params['18_table_relationships'] = JSON.stringify(covered);
  else delete params['18_table_relationships'];
  return params;
}

function tableIsPicked(table, metadata) {
  const picked = new Set(String(metadata || '').split(',').map(scopeKeyOf).filter(Boolean));
  const parts = scopeKeyOf(table).split('.');
  return [parts.join('.'), parts.slice(0, 2).join('.'), parts[0]].some((name) => picked.has(name));
}

const DEFAULT_GENERATION_PATH = './../demos/';

const MATCH_PHASE_VALID = ['match', 'accept'];

// REQ-578: Generate Use Cases is no longer a launch operation; Match Use Cases takes 19_match_phase match (default) or accept.
function validateOperationParams(params) {
  const operation = String(params['15_operation'] ?? '').trim();
  if (operation === 'Generate Use Cases') throw paramError('Generate Use Cases is no longer a launch operation. Start a new Discover Use Cases run with the same scope, or use Match Use Cases on a finished one.');
  const phase = String(params['19_match_phase'] ?? '').trim();
  if (operation === 'Match Use Cases') {
    if (phase && !MATCH_PHASE_VALID.includes(phase)) throw paramError(`19_match_phase must be one of: ${MATCH_PHASE_VALID.join(', ')}.`);
    params['19_match_phase'] = phase || 'match';
  } else if (phase) {
    throw paramError('19_match_phase applies to Match Use Cases only.');
  }
}

function sanitizeInspireNotebookJobParams(params, { scopePicks } = {}) {
  validateOperationParams(params);
  normalizeUseCasesQualityParams(params);
  normalizeDiscoveryTypeParams(params);
  validateStrategicContextParams(params);
  validateBestOfBestCountParams(params);
  validateTableScopeParams(params, scopePicks ?? params['01_uc_metadata']);
  validateRelationshipParams(params, scopePicks ?? params['01_uc_metadata']);
  // REQ-1478: the agent notebook refuses a run with no business name, so no job starts without one (a typed name always wins).
  const businessName = String(params['00_business_name'] ?? '').trim();
  if (!businessName) throw paramError('Business Name is required to start a run; enter the business name and start again.');
  params['00_business_name'] = businessName;
  const out = {};
  for (const k of [...INSPIRE_NOTEBOOK_WIDGET_KEYS, ...INSPIRE_JOB_ONLY_PARAM_KEYS]) {
    if (!Object.prototype.hasOwnProperty.call(params, k)) continue;
    const v = params[k];
    if (v == null) continue;
    out[k] = String(v);
  }
  if (!out['13_generate_genie_code_for']) out['13_generate_genie_code_for'] = GENIE_CODE_DEFAULT_COUNT;
  delete out.discover_auto_genie_top_n;
  return withInspireInstallParams(out);
}

function inspireTestTag() {
  return inspireTagValue(String(process.env.INSPIRE_TEST_TAG || '').trim());
}

function withInspireInstallParams(params) {
  delete params[INSPIRE_ASSETS_PARAM];
  delete params[INSPIRE_TEST_TAG];
  const assets = String(process.env.INSPIRE_ASSETS_PATH || '').trim();
  if (assets) params[INSPIRE_ASSETS_PARAM] = assets;
  const test = inspireTestTag();
  if (test) params[INSPIRE_TEST_TAG] = test;
  return params;
}

/** Static + task-value parameters for demo pipeline task 2 (Inspire discovery). */
function buildDemoInspireDiscoveryParams({ inspireDatabase, sessionId, generateTaskKey = 'generate_demo_data', discoveryType = DISCOVERY_TYPE_DEFAULT, generationPath = '', currencyParams = {} }) {
  const tk = generateTaskKey;
  const raw = {
    '15_operation': 'Discover Use Cases',
    '00_business_name': `{{tasks.${tk}.values.display_name}}`,
    '01_uc_metadata': `{{tasks.${tk}.values.uc_metadata}}`,
    '02_inspire_database': inspireDatabase,
    '03_discovery_type': discoveryType || DISCOVERY_TYPE_DEFAULT,
    '04_table_election': 'All Tables',
    '05_use_cases_quality': USE_CASES_QUALITY_DEFAULT,
    '06_business_domains': '',
    '07_business_priorities': 'Increase Revenue',
    '08_generation_instructions': `{{tasks.${tk}.values.user_description}}`,
    '10_strategic_context': '',
    '11_generation_path': String(generationPath || '').trim() || DEFAULT_GENERATION_PATH,
    '12_documents_languages': 'English',
    '13_generate_genie_code_for': GENIE_CODE_DEFAULT_COUNT,
    '14_session_id': sessionId,
    ...currencyParams,
  };
  raw[READABLE_TABLES_PARAM] = `{{tasks.${tk}.values.readable_tables}}`;
  raw[METADATA_SNAPSHOT_PARAM] = GENERATED_SNAPSHOT;
  return sanitizeInspireNotebookJobParams(raw);
}

const TAG_KEY_MAX = 127;
const TAG_CLOUD_VALUE_MAX = { aws: 255, azure: 255, gcp: 63 };
const TAG_UNKNOWN_VALUE_MAX = 63;
const TAG_CLOUD_DISCOVERY_TIMEOUT_MS = 5000;
let tagCloud = '';

async function loadInspireTagCloud(host, fetchImpl = fetch) {
  tagCloud = '';
  const base = String(host || '').trim().replace(/\/+$/, '');
  if (!base) return tagCloud;
  try {
    const resp = await fetchImpl(`${base}/.well-known/databricks-config`, { signal: AbortSignal.timeout(TAG_CLOUD_DISCOVERY_TIMEOUT_MS) });
    if (!resp.ok) return tagCloud;
    const cloud = String((await resp.json()).cloud || '').trim().toLowerCase();
    if (Object.hasOwn(TAG_CLOUD_VALUE_MAX, cloud)) tagCloud = cloud;
  } catch {
    tagCloud = '';
  }
  return tagCloud;
}

function inspireTagCloud() {
  return tagCloud;
}

function inspireTagValueMax() {
  return TAG_CLOUD_VALUE_MAX[tagCloud] ?? TAG_UNKNOWN_VALUE_MAX;
}
const TAG_LIST_SEP = ' ';
const TAG_ITEM_BAD = /[^A-Za-z0-9+=.:@_-]/g;
const RESOURCE_TAG_RULES = {
  job: { keyBad: /[^A-Za-z0-9._-]/g, keyMax: TAG_KEY_MAX, value: /^[\w +\-=.:/@]*$/, valueBad: /[^A-Za-z0-9+=.:/@_ -]/g, get valueMax() { return inspireTagValueMax(); } },
  uc: { keyBad: /[^A-Za-z0-9_]/g, keyMax: 256, value: /^[\s\S]*$/, valueBad: null, valueMax: 256 },
};

function resourceTagRule(kind) {
  if (!Object.hasOwn(RESOURCE_TAG_RULES, kind)) throw new Error(`no tag rule for resource kind ${kind}`);
  return RESOURCE_TAG_RULES[kind];
}

function cleanTag(value, bad, max) {
  return String(value ?? '').replace(bad, '_').replace(/_+/g, '_').replace(/^[_.-]+|[_.-]+$/g, '').slice(0, max);
}

function resourceTagKey(kind, key) {
  const rule = resourceTagRule(kind);
  return cleanTag(key, rule.keyBad, rule.keyMax);
}

function resourceTagValue(kind, value) {
  const rule = resourceTagRule(kind);
  const text = String(value ?? '');
  if (text.length <= rule.valueMax && text === text.trim() && rule.value.test(text)) return text;
  const cleaned = rule.valueBad ? cleanTag(text, rule.valueBad, rule.valueMax) : text;
  return cleaned.trim().slice(0, rule.valueMax).trim();
}

function inspireTagList(items) {
  let joined = '';
  const max = inspireTagValueMax();
  for (const item of new Set(items.map((item) => cleanTag(item, TAG_ITEM_BAD, max)).filter(Boolean))) {
    const next = joined ? `${joined}${TAG_LIST_SEP}${item}` : item;
    if (next.length > max) break;
    joined = next;
  }
  return joined;
}

function inspireTagListItems(value, legacySep = '') {
  const items = String(value ?? '').split(/[\s,]+/).filter(Boolean);
  return legacySep ? items.flatMap((item) => item.split(legacySep)).filter(Boolean) : items;
}

function inspireTagValue(value) {
  return cleanTag(value, /[^A-Za-z0-9._-]/g, inspireTagValueMax());
}

/**
 * The use case NAME tag value: lower snake_case of the full name ("Predict Customer Churn" -> predict_customer_churn).
 * Shared contract with the notebook's inspire_usecase_name_tag (Python mirror); parity is pinned by agent/tests/fixtures/usecase_name_cases.json.
 * Non-ASCII characters (after NFKD, combining marks dropped) become word separators, so a name with no ASCII letters encodes to ''.
 * Truncation keeps whole words within max; with no word boundary it cuts at max.
 */
const NAME_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decodeEntities = (text) => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] !== '#') return NAME_ENTITIES[e.toLowerCase()] ?? m;
  const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
});

function useCaseNameTag(name, max = inspireTagValueMax()) {
  const ascii = decodeEntities(String(name ?? '')).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x00-\x7f]/g, ' ');
  const slug = ascii.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  if (slug.length <= max) return slug;
  const cut = slug.slice(0, max + 1);
  const boundary = cut.lastIndexOf('_');
  const kept = boundary > 0 ? slug.slice(0, boundary) : slug.slice(0, max);
  return kept.replace(/_+$/, '');
}

const USE_CASE_NAME_TAG = 'dbx_inspire_ai_usecase_name';

function inspireJobTags({ runType, params = {}, businessName = '', notebookFilename = '', useCaseIds = [], useCaseName = '', value = {} }) {
  // The name tag is set only when the run covers exactly one use case: a Discover or multi-use-case run has no single name to report.

  const sessionId = inspireTagValue(params['14_session_id']);
  const ids = [...new Set(useCaseIds.map(inspireTagValue).filter(Boolean))];
  const specVersion = inspireTagValue(params.inspire_implement_spec_version);
  const tags = {
    inspire_version: INSPIRE_AGENT_VERSION,
    dbx_inspire_ai_version: INSPIRE_AGENT_VERSION,
    dbx_inspire_ai_business: inspireTagValue(businessName),
    dbx_inspire_ai_type: runType,
    dbx_inspire_ai_run_type: runType,
    dbx_inspire_ai_usecases: String(ids.length),
    dbx_inspire_ai_notebook: inspireTagValue(notebookFilename),
    dbx_inspire_ai_launcher_source: inspireTagValue('Inspire App'),
    ...valueTagParts({ atStake: value.atStake, counts: value.counts || { use_cases: ids.length } }), // REQ-629: refreshed after each run and value save
  };
  if (sessionId) {
    tags.dbx_inspire_ai_session = sessionId;
    tags.dbx_inspire_ai_session_id = sessionId;
  }
  if (ids.length) tags.dbx_inspire_ai_usecase_id = inspireTagList(ids);
  // One use case only: a Discover or multi-use-case run has no single name, so it carries none.
  const name = ids.length === 1 ? useCaseNameTag(useCaseName) : '';
  if (name) tags[USE_CASE_NAME_TAG] = name;
  if (specVersion) tags.dbx_inspire_ai_spec_version = specVersion;
  const test = inspireTestTag();
  if (test) tags[INSPIRE_TEST_TAG] = test;
  return resourceTags('job', tags);
}

function resourceTags(kind, tags) {
  return Object.fromEntries(Object.entries(tags).map(([key, value]) => [resourceTagKey(kind, key), resourceTagValue(kind, value)]));
}

function inspireTaskCompute(clusterId) {
  return clusterId
    ? { existing_cluster_id: clusterId }
    : { environment_key: INSPIRE_ENVIRONMENT_KEY, disable_auto_optimization: true };
}

function inspireJobEnvironments(clusterId) {
  return clusterId
    ? {}
    : { environments: [{ environment_key: INSPIRE_ENVIRONMENT_KEY, spec: { environment_version: INSPIRE_ENVIRONMENT_VERSION } }] };
}

function inspireJobEnvironmentChange(settings) {
  const current = Array.isArray(settings && settings.environments) ? settings.environments : [];
  const environments = current.map((environment) => {
    const spec = { ...(environment && environment.spec), environment_version: INSPIRE_ENVIRONMENT_VERSION };
    delete spec.client;
    delete spec.dependencies;
    return { ...environment, spec };
  });
  if (JSON.stringify(environments) === JSON.stringify(current)) return null;
  const versions = current.map((environment) => {
    const spec = (environment && environment.spec) || {};
    return String(spec.environment_version || spec.client || 'with no version');
  });
  return { environments, from: [...new Set(versions)].join(', ') };
}

function inspireJobEnvironmentWarning(jobId, { from = '', reason }) {
  const need = `In a workspace with no internet the run needs serverless environment ${INSPIRE_ENVIRONMENT_VERSION}, `
    + 'because the packages go/inspire installs offline are built for it.';
  return from
    ? `go/inspire could not move job ${jobId} from serverless environment ${from} to environment ${INSPIRE_ENVIRONMENT_VERSION} `
      + `(${reason}), so this run uses environment ${from}. ${need}`
    : `go/inspire could not read job ${jobId} to check its serverless environment (${reason}), `
      + `so this run uses the environment the job already has. ${need}`;
}

function inspireJobTestTagChange(settings) {
  const current = settings && settings.tags && typeof settings.tags === 'object' ? settings.tags : {};
  const tags = { ...current };
  delete tags[INSPIRE_TEST_TAG];
  const test = resourceTagValue('job', inspireTestTag());
  if (test) tags[INSPIRE_TEST_TAG] = test;
  return current[INSPIRE_TEST_TAG] === tags[INSPIRE_TEST_TAG] ? null : { tags, from: current[INSPIRE_TEST_TAG] || '', to: test };
}

function inspireJobTestTagWarning(jobId, { from = '', to = '', reason }) {
  return to
    ? `go/inspire could not tag job ${jobId} with ${INSPIRE_TEST_TAG}=${to} (${reason}), so usage reports may count this test run.`
    : `go/inspire could not remove the tag ${INSPIRE_TEST_TAG}=${from} from job ${jobId} (${reason}), so usage reports may leave this run out.`;
}

function parseMaybeJson(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'object') return value;
  if (typeof value !== 'string') return null;
  const t = value.trim();
  if (!t) return null;
  try {
    return parseExactJson(t);
  } catch {
    return null;
  }
}

/** True when a use case shipped as a valid below-bar fallback (not an empty result). */
function belowBarLabelFromUseCase(uc) {
  if (!uc || typeof uc !== 'object') return '';
  const flags = parseMaybeJson(uc.selection_flags) || parseMaybeJson(uc.selectionFlags);
  if (flags && typeof flags === 'object') {
    for (const key of ['elite_fallback_pick', 'elite_fallback_near_miss', 'elite_coverage_pick', 'label', 'reason']) {
      const v = flags[key];
      if (v != null && String(v).trim()) return String(v).trim();
    }
    for (const v of Object.values(flags)) {
      if (typeof v === 'string' && /below the /i.test(v)) return v.trim();
    }
  }
  const reason = uc.selection_drop_reason || uc.selectionDropReason;
  if (reason && /below the /i.test(String(reason))) return String(reason).trim();
  return '';
}

const V130_JSON_FIELDS = ['strategy_alignment', 'kpis', 'expected_key_results', 'data_evidence', 'value_estimate'];
const V130_LINE_FIELDS = ['measures_of_success', 'financial_benefits', 'non_financial_benefits'];
const KIND_TEXT_FIELDS = ['use_case_kind', 'kind_family', 'app_layout', 'serving_summary', 'method_summary', 'value_source',
  'selection_basis', 'selection_replaced', 'name_with_technique', 'suggested_group_by', 'record_level', 'value_estimate_text'];

function splitText(value, separator) {
  if (value == null || value === '') return [];
  return String(value)
    .split(separator)
    .map((part) => part.trim())
    .filter(Boolean);
}

function normalizeV130UseCaseFields(row) {
  for (const field of V130_JSON_FIELDS) row[field] = parseMaybeJson(row[field]);
  for (const field of V130_LINE_FIELDS) row[field] = splitText(row[field], '\n');
  row.foundation_ids = splitText(row.foundation_ids, ',');
  row.strategy_path = row.strategy_path == null || row.strategy_path === '' ? null : String(row.strategy_path);
  row.use_case_key = row.use_case_key == null || row.use_case_key === '' ? null : String(row.use_case_key);
  const flag = String(row.best_of_best ?? '').trim().toUpperCase();
  row.best_of_best = flag === 'Y' || flag === 'N' ? flag : null;
  const rank = Number.parseInt(String(row.best_of_best_rank ?? ''), 10);
  row.best_of_best_rank = row.best_of_best === 'Y' && Number.isFinite(rank) ? rank : null;
  const score = Number.parseFloat(String(row.best_of_best_score ?? ''));
  row.best_of_best_score = Number.isFinite(score) ? score : null;
  row.best_of_best_reason = row.best_of_best_reason == null || row.best_of_best_reason === '' ? null : String(row.best_of_best_reason);
  for (const field of KIND_TEXT_FIELDS) row[field] = row[field] == null || String(row[field]).trim() === '' ? null : String(row[field]).trim();
  const gap = Number.parseFloat(String(row.selection_score_gap ?? ''));
  row.selection_score_gap = Number.isFinite(gap) ? gap : null;
  return row;
}

// The two agent notebooks. Discover and Match run on the discover notebook; Implement and Genie regeneration on the generate notebook.
const AGENT_NOTEBOOKS = Object.freeze({ discover: 'inspire_discover', generate: 'inspire_generate' });

/** The pre-split notebook, still shipped and still a name the installer may have written. */
const LEGACY_AGENT_NOTEBOOK = 'dbx_inspire_ai_agent';

/** True when the last segment of a notebook path is one of Inspire's own names; any other name was picked by a person. */
function isInspireDefaultNotebook(notebookPath) {
  const base = String(notebookPath || '').replace(/\/+$/, '').split('/').pop();
  return base === LEGACY_AGENT_NOTEBOOK || base === AGENT_NOTEBOOKS.discover || base === AGENT_NOTEBOOKS.generate;
}

function agentNotebookFor({ jobType, operation } = {}) {
  if (jobType === 'discovery') return AGENT_NOTEBOOKS.discover;
  if (jobType === 'implement' || jobType === 'genie_regen') return AGENT_NOTEBOOKS.generate;
  throw new Error(`No agent notebook for jobType "${jobType}"`);
}

/** REQ-617: Databricks refuses a run whose parameter values pass 10,000 characters together. Past the budget the largest values are saved in
 *  one row of the Inspire Database (the notebook reads it back by inspire_params_ref); the rest, and 02_inspire_database, stay inline. */
const PARAMS_BUDGET = 9000;
const PARAMS_TABLE = '__inspire_launch_params';
async function spillLargeParams(params, execute, newRef = () => require('crypto').randomUUID()) {
  const size = (o) => JSON.stringify(o).length;
  if (size(params) <= PARAMS_BUDGET) return params;
  const table = quoted(params['02_inspire_database'], PARAMS_TABLE);
  if (!table) return params;
  const ref = newRef();
  const kept = { ...params, inspire_params_ref: ref };
  const spilled = {};
  const big = Object.keys(params).filter((k) => k !== '02_inspire_database' && typeof params[k] === 'string').sort((a, b) => params[b].length - params[a].length);
  for (const k of big) {
    if (size(kept) <= PARAMS_BUDGET) break;
    spilled[k] = params[k];
    delete kept[k];
  }
  await execute(`CREATE TABLE IF NOT EXISTS ${table} (ref STRING, params STRING, created_at TIMESTAMP)`);
  await execute(`INSERT INTO ${table} VALUES (:ref, :params, current_timestamp())`, [
    { name: 'ref', value: ref, type: 'STRING' },
    { name: 'params', value: JSON.stringify(spilled), type: 'STRING' },
  ]);
  return kept;
}

async function readSpilledParams(params, execute) {
  const ref = String((params && params.inspire_params_ref) || '').trim();
  const { inspire_params_ref: _gone, ...rest } = params || {};
  if (!ref) return rest;
  const table = quoted(rest['02_inspire_database'], PARAMS_TABLE);
  if (!table) return rest;
  const result = await execute(`SELECT params FROM ${table} WHERE ref = :ref`, [{ name: 'ref', value: ref, type: 'STRING' }]);
  const cell = result && result.result && result.result.data_array && result.result.data_array[0] && result.result.data_array[0][0];
  return cell ? { ...rest, ...parseExactJson(cell) } : rest;
}

module.exports = {
  spillLargeParams,
  readSpilledParams,
  AGENT_NOTEBOOKS,
  agentNotebookFor,
  isInspireDefaultNotebook,
  INSPIRE_AGENT_VERSION,
  inspireReleaseLabel,
  inspireReleaseDisplayLabel,
  parseTableScopeText,
  INSPIRE_ENVIRONMENT_VERSION,
  INSPIRE_NOTEBOOK_WIDGET_KEYS,
  IMPLEMENT_RUN_ID_PARAM,
  INSPIRE_JOB_ONLY_PARAM_KEYS,
  INSPIRE_ASSETS_PARAM,
  USE_CASES_QUALITY_VALID,
  USE_CASES_QUALITY_DEFAULT,
  USE_CASES_QUALITY_ALIASES,
  DISCOVERY_TYPE_VALID,
  DISCOVERY_TYPE_DEFAULT,
  DISCOVERY_TYPE_ALIASES,
  GENIE_CODE_DEFAULT_COUNT,
  STRATEGIC_CONTEXT_MAX_BYTES,
  BEST_OF_BEST_MAX_COUNT,
  BEST_OF_BEST_DEFAULT_COUNT,
  DEFAULT_GENERATION_PATH,
  buildDemoInspireDiscoveryParams,
  inspireTagValue,
  inspireTagValueMax,
  inspireTagCloud,
  loadInspireTagCloud,
  inspireTagList,
  inspireTagListItems,
  resourceTagKey,
  resourceTagValue,
  RESOURCE_TAG_RULES,
  TAG_LIST_SEP,
  inspireJobTags,
  useCaseNameTag,
  USE_CASE_NAME_TAG,
  withInspireInstallParams,
  INSPIRE_TEST_TAG,
  inspireJobEnvironmentChange,
  inspireJobEnvironmentWarning,
  inspireJobTestTagChange,
  inspireJobTestTagWarning,
  inspireJobEnvironments,
  inspireTaskCompute,
  sanitizeInspireNotebookJobParams,
  normalizeUseCasesQualityParams,
  normalizeDiscoveryTypeParams,
  validateStrategicContextParams,
  validateBestOfBestCountParams,
  validateTableScopeParams,
  narrowTableScopeToPicks,
  withChosenTableScope,
  withReadableTables,
  withMetadataSnapshot,
  withAppPrincipal,
  previewScopesOf,
  validateRelationshipParams,
  parseMaybeJson,
  belowBarLabelFromUseCase,
  V130_JSON_FIELDS,
  V130_LINE_FIELDS,
  normalizeV130UseCaseFields,
};
