const { isInt64Id } = require('./int64Id');
const FEEDBACK_STATUSES = ['accepted', 'rejected', 'planned', 'implemented'];
const FEEDBACK_NOT_AVAILABLE =
  'Feedback turns on after the next go/inspire run in this go/inspire Database; then mark each use case Accepted, Planned, Implemented or Reject on its card.';
const MAX_KEY_CHARS = 300;
const MAX_REASON_CHARS = 2000;

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function isMissingTableError(err) {
  const msg = String((err && err.message) || err || '');
  if (/\bwarehouse\b/i.test(msg)) return false;
  // C94-REVIEW-CONSOLE-ERRS: every spelling of "the table is not there" (a session with no value ledger is one), so none of them becomes a 500.
  return /\b(?:TABLE_OR_VIEW_NOT_FOUND|SCHEMA_NOT_FOUND|DELTA_TABLE_NOT_FOUND|DELTA_PATH_DOES_NOT_EXIST)\b/.test(msg)
    || /\b(?:table|view|schema|relation)\b.*?\b(?:does not exist|doesn't exist|cannot be found)\b/i.test(msg)
    || /\b(?:table|view|schema)(?: or view)? not found\b/i.test(msg);
}

// A missing table or a missing catalog (a picked or configured catalog that is gone): the one detector for sites that treat both as "nothing there".
function firstRunList(err) {
  return isMissingObjectError(err) ? { rows: [], truncated: false, first_run: true } : null;
}

function isMissingObjectError(err) {
  return isMissingTableError(err) || /\b(?:CATALOG_NOT_FOUND|NO_SUCH_CATALOG_EXCEPTION|CATALOG_DOES_NOT_EXIST|SCHEMA_DOES_NOT_EXIST|TABLE_DOES_NOT_EXIST)\b/.test(String((err && err.message) || err || ''));
}

function validateFeedbackBody(body) {
  const input = body || {};
  const sessionId = String(input.session_id ?? '').trim();
  if (!isInt64Id(sessionId)) throw badRequest('session_id must be numeric.');
  const status = String(input.status || '').trim().toLowerCase();
  if (!FEEDBACK_STATUSES.includes(status)) throw badRequest(`status must be one of: ${FEEDBACK_STATUSES.join(', ')}.`);
  const useCaseKey = String(input.use_case_key || '').trim();
  if (!useCaseKey || useCaseKey.length > MAX_KEY_CHARS) {
    throw badRequest(`use_case_key is required (at most ${MAX_KEY_CHARS} characters).`);
  }
  const reason = String(input.reason || '').trim();
  if (reason.length > MAX_REASON_CHARS) throw badRequest(`reason is at most ${MAX_REASON_CHARS} characters.`);
  return {
    sessionId,
    status,
    useCaseKey,
    reason,
    useCaseId: String(input.use_case_id || '').trim().slice(0, 64),
    useCaseTitle: String(input.use_case_title || '').trim().slice(0, 500),
  };
}

function feedbackInsertStatement(table, values, businessName, updatedBy) {
  return {
    sql:
      `INSERT INTO ${table} (session_id, business_name, use_case_id, use_case_key, use_case_title, status, reason, ` +
      'updated_by, updated_at) VALUES (:session_id, :business_name, :use_case_id, :use_case_key, :use_case_title, ' +
      ':status, :reason, :updated_by, current_timestamp())',
    parameters: [
      { name: 'session_id', value: values.sessionId, type: 'BIGINT' },
      { name: 'business_name', value: String(businessName || ''), type: 'STRING' },
      { name: 'use_case_id', value: values.useCaseId, type: 'STRING' },
      { name: 'use_case_key', value: values.useCaseKey, type: 'STRING' },
      { name: 'use_case_title', value: values.useCaseTitle, type: 'STRING' },
      { name: 'status', value: values.status, type: 'STRING' },
      { name: 'reason', value: values.reason, type: 'STRING' },
      { name: 'updated_by', value: String(updatedBy || '').slice(0, 320), type: 'STRING' },
    ],
  };
}

function sessionBusinessStatement(sessionTable, sessionId) {
  return {
    sql: `SELECT business_name FROM ${sessionTable} WHERE session_id = :sid LIMIT 1`,
    parameters: [{ name: 'sid', value: String(sessionId), type: 'BIGINT' }],
  };
}

function feedbackHistoryStatement(table, businessName) {
  return {
    sql:
      `SELECT session_id, use_case_id, use_case_key, use_case_title, status, reason, updated_by, updated_at FROM ${table} ` +
      'WHERE lower(business_name) = lower(:business) ORDER BY updated_at DESC LIMIT 5000',
    parameters: [{ name: 'business', value: String(businessName || '').trim(), type: 'STRING' }],
  };
}

function latestFeedbackByKey(history) {
  const latest = new Map();
  for (const row of history || []) {
    if (row && row.use_case_key && !latest.has(row.use_case_key)) latest.set(row.use_case_key, row);
  }
  return [...latest.values()];
}

module.exports = {
  FEEDBACK_STATUSES,
  FEEDBACK_NOT_AVAILABLE,
  isMissingTableError,
  isMissingObjectError,
  firstRunList,
  validateFeedbackBody,
  feedbackInsertStatement,
  sessionBusinessStatement,
  feedbackHistoryStatement,
  latestFeedbackByKey,
};
