const { AsyncLocalStorage } = require('node:async_hooks');
const { parseExactJson } = require('./exactJson');
const { NO_GRANTS_ASKED } = require('./apiRefusal');

const SCIM_ME_PATH = '/api/2.0/preview/scim/v2/Me';
const APP_TOKEN = 'app';
const PERSON_TOKEN = 'person';
const FROM_HEADERS = 'forwarded_headers';
const FROM_FORWARDED_TOKEN = 'forwarded_token';
const FROM_REQUEST_TOKEN = 'request_token';
const FROM_SERVICE_PRINCIPAL = 'service_principal';
const ONLY_SERVICE_PRINCIPAL = 'this request names no signed-in person, only the App itself';

const NO_PERSON_GRANTS_HEADER = 'x-inspire-no-person-grants';
const grantsHeld = new AsyncLocalStorage();
const GRANT_PATH = /\/(?:permissions|access-control|rule-sets)\/|\/scim\/v2\//i;
const GRANTING_JOB = /dbx_generate_demo_data|"dbx_inspire_ai_(?:run_)?type"\s*:\s*"implement"/;
const NO_GRANTS_JOB = /"no_person_grants"\s*:\s*"yes"/;
const JOB_ID = /"job_id"\s*:\s*"?(\d+)/;
const GRANT_SQL = /\b(?:GRANT|REVOKE|DENY)\b|\bOWNER\s+TO\b|\bSET\s+OWNER\b|\bEXECUTE\s+IMMEDIATE\b/i;
const SQL_TEXT_OR_COMMENT = /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`|--[^\n]*|\/\*[\s\S]*?\*\//g;

function runHeld(fn) {
  return grantsHeld.run({ jobs: new Set() }, fn);
}

function grantsAreHeld() {
  return Boolean(grantsHeld.getStore());
}

function withoutGrantsWhenAsked(req, res, next) {
  return headerText(req, NO_PERSON_GRANTS_HEADER) ? runHeld(next) : next();
}

const APP_GRANTING_STEP = /^\/api\/(?:settings\/run|access)(?:[/?]|$)/;

function appCallNotRun(req, method, path) {
  const held = grantsHeld.getStore() || headerText(req, NO_PERSON_GRANTS_HEADER);
  return held && String(method).toUpperCase() === 'POST' && APP_GRANTING_STEP.test(String(path)) ? `not run: POST ${String(path).split('?')[0]} on the use case's App ${NO_GRANTS_ASKED}` : '';
}

function noPersonGrantsHeaders(req) {
  return grantsHeld.getStore() || headerText(req, NO_PERSON_GRANTS_HEADER) ? { [NO_PERSON_GRANTS_HEADER]: '1' } : {};
}

function statementOf(body) {
  try { return String(parseExactJson(String(body)).statement ?? ''); } catch { return String(body ?? ''); }
}

function grantNotRun(apiPath, options = {}) {
  if (!grantsHeld.getStore()) return '';
  const method = String(options.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD') return '';
  const path = String(apiPath || '').split('?')[0];
  const statement = statementOf(options.body);
  const sql = statement.replace(SQL_TEXT_OR_COMMENT, ' ');
  const changes = GRANT_PATH.test(path) ? `${method} ${path}`
    : /\/sql\/statements\/?$/.test(path) && GRANT_SQL.test(sql) ? statement.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200)
    : /\/unity-catalog\//.test(path) && /"owner"\s*:/.test(String(options.body || '')) ? `${method} ${path} (owner)`
    : /\/jobs\/(?:create|reset|update|runs\/submit)\/?$/.test(path) && GRANTING_JOB.test(String(options.body || '')) && !NO_GRANTS_JOB.test(String(options.body || '')) ? `${method} ${path} (a job whose code grants)`
    : /\/jobs\/(?:run-now|runs\/repair)\/?$/.test(path) && !grantsHeld.getStore().jobs.has((JOB_ID.exec(String(options.body || '')) || [])[1]) ? `${method} ${path} (a job this request did not create)` : '';
  return changes ? `not run: ${changes} ${NO_GRANTS_ASKED}` : '';
}

async function noteJobCreated(apiPath, resp) {
  const held = grantsHeld.getStore();
  if (!held || !resp || !resp.ok || typeof resp.clone !== 'function' || !/\/jobs\/create\/?$/.test(String(apiPath || '').split('?')[0])) return;
  const id = (JOB_ID.exec(await resp.clone().text().catch(() => '')) || [])[1];
  if (id) held.jobs.add(id);
}

function headerText(req, name) {
  const raw = req && req.headers ? req.headers[name] : undefined;
  return String((Array.isArray(raw) ? raw[0] : raw) ?? '').trim();
}

function bearerText(value) {
  return String(value ?? '').trim().replace(/^bearer(?:\s+|$)/i, '').trim();
}

function forwardedTokenOf(req) {
  return bearerText(headerText(req, 'x-forwarded-access-token'));
}

function isAppToken(req) {
  return Boolean(req) && req.dbTokenKind === APP_TOKEN;
}

function personTokenOf(req) {
  const forwarded = forwardedTokenOf(req);
  if (forwarded) return forwarded;
  return isAppToken(req) ? '' : String((req && req.dbToken) || '').trim();
}

function principalOf(me) {
  const data = me && typeof me === 'object' ? me : {};
  const email = Array.isArray(data.emails) && data.emails[0] && typeof data.emails[0] === 'object' ? data.emails[0].value : '';
  const username = String(data.userName || email || '').trim();
  return {
    username,
    display_name: String(data.displayName || '').trim() || username,
    service: String(data.applicationId || '').trim() !== '',
  };
}

function forwardedPerson(req) {
  const email = headerText(req, 'x-forwarded-email');
  const preferred = headerText(req, 'x-forwarded-preferred-username');
  const user = headerText(req, 'x-forwarded-user');
  const username = email || preferred || user;
  return username ? { username, display_name: preferred || username, source: FROM_HEADERS } : null;
}

function failureText(got) {
  const data = got && got.data && typeof got.data === 'object' ? got.data : {};
  return String(data.detail || data.message || data.error || data.raw || `the workspace answered ${got ? got.status : 0} for the signed-in identity`);
}

function noPerson(service = '', error = null) {
  return { username: '', display_name: '', source: FROM_SERVICE_PRINCIPAL, service_principal: service, ...(error ? { error } : {}) };
}

async function requestPerson(req, readMe) {
  const headers = forwardedPerson(req);
  if (headers) return headers;
  const forwarded = forwardedTokenOf(req);
  const token = String((req && req.dbToken) || '').trim();
  const tries = [];
  if (forwarded) tries.push([forwarded, FROM_FORWARDED_TOKEN]);
  if (token && token !== forwarded) tries.push([token, isAppToken(req) ? FROM_SERVICE_PRINCIPAL : FROM_REQUEST_TOKEN]);
  let failed = null;
  for (const [asked, source] of tries) {
    const got = await readMe(asked);
    if (!got || !got.ok) {
      failed = { source, error: { status: got ? got.status : 0, message: failureText(got) } };
      continue;
    }
    const who = principalOf(got.data);
    if (source === FROM_SERVICE_PRINCIPAL || who.service || !who.username) return noPerson(who.display_name || who.username);
    return { username: who.username, display_name: who.display_name, source };
  }
  if (!failed) return noPerson();
  if (failed.source === FROM_SERVICE_PRINCIPAL) return noPerson('', failed.error);
  return { username: '', display_name: '', source: failed.source, error: failed.error };
}

function personProblem(person) {
  if (person && person.username) return '';
  if (person && person.error) return `your sign-in could not be read: ${person.error.message}`;
  return ONLY_SERVICE_PRINCIPAL;
}

function meResponse(person) {
  return {
    username: person.username,
    displayName: person.display_name,
    source: person.source,
    ...(person.source === FROM_SERVICE_PRINCIPAL ? { service_principal: person.service_principal || '', why: personProblem(person) } : {}),
  };
}

module.exports = {
  SCIM_ME_PATH,
  APP_TOKEN,
  PERSON_TOKEN,
  FROM_HEADERS,
  FROM_FORWARDED_TOKEN,
  FROM_REQUEST_TOKEN,
  FROM_SERVICE_PRINCIPAL,
  ONLY_SERVICE_PRINCIPAL,
  NO_PERSON_GRANTS_HEADER,
  withoutGrantsWhenAsked,
  runHeld,
  grantsAreHeld,
  noPersonGrantsHeaders,
  appCallNotRun,
  grantNotRun,
  noteJobCreated,
  forwardedTokenOf,
  personTokenOf,
  principalOf,
  requestPerson,
  personProblem,
  meResponse,
};
