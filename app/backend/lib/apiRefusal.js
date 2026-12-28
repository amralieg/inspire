const { parseExactJson } = require('./exactJson');
const { redactSecrets } = require('./redact');

const REASON_CAP = 300;
// RC6-WIZ-01: the workspace's raw scope refusal (with its ReqId) is never shown; the person gets what to do instead.
const NO_GRANTS_ASKED = '(this request asked go/inspire to change no grants)';
const SCOPE_REFUSED = /does not have required scopes|missing the required OAuth scope|required scope/i;
const SCOPE_PLAIN = 'Access to this data is approved by its owner. Copy the SQL below and send it to them';
// RC11K5-K04-01: the workspace's "service principal ID is missing" is about Inspire's own account, never a thing the person can fix.
const SP_MISSING = /principal\s+id\s+is\s+missing/i;
const SP_PLAIN = 'go/inspire could not file this request for its own account, so ask your data owner to give it access';
const plainScope = (reason) => (SCOPE_REFUSED.test(reason) ? SCOPE_PLAIN : SP_MISSING.test(reason) ? SP_PLAIN : plainDenial(reason));

// REQ-041: a refusal reads as one plain sentence. The code word (PERMISSION_DENIED), a GRANT statement and an owner's email never sit in it:
// the owner is "your data owner", and the exact GRANT lives in the Permission Required dialog under its details.
const DENIAL_CODE = /\[?\b(?:PERMISSION_DENIED|INSUFFICIENT_PERMISSIONS)\b\]?:?\s*/g;
const OWNER_EMAIL = /\b(?:the |its )?(?:data )?owner\s*\(\s*[^\s()@]+@[^\s()]+\s*\)/gi;
const ANY_EMAIL = /[^\s()@,;]+@[^\s(),;]+\.[A-Za-z]{2,}/g;
const GRANT_TAIL = /[\s,;]*(?:\b[Oo]r\s+)?(?:\b[Rr]un\s+)?\bGRANT\b.*$/;
function plainDenial(reason) {
  if (!DENIAL_CODE.test(reason) && !/\bGRANT\b/.test(reason) && !ANY_EMAIL.test(reason)) return reason;
  DENIAL_CODE.lastIndex = 0;
  ANY_EMAIL.lastIndex = 0;
  return reason.replace(DENIAL_CODE, '').replace(OWNER_EMAIL, 'your data owner').replace(ANY_EMAIL, 'your data owner')
    .replace(/\bContact (?:the |its )?(?:data )?owner\b(?! )/i, 'Contact your data owner').replace(GRANT_TAIL, '').replace(/\s+/g, ' ').trim().replace(/[.,;]$/, '');
}

// The platform's own reason for a refusal: its human message (or error_description), redacted and capped. The JSON
// envelope, error_code and request_id never reach the person. Text that is not JSON is taken as the reason itself.
function platformReasonOf(body) {
  const text = String(body ?? '').trim();
  if (!text) return '';
  let reason = text;
  if (/^[{[]/.test(text)) {
    try {
      const parsed = parseExactJson(text);
      reason = parsed && typeof parsed === 'object'
        ? (typeof parsed.message === 'string' ? parsed.message : (typeof parsed.error_description === 'string' ? parsed.error_description : ''))
        : '';
    } catch {
      reason = '';
    }
  }
  return plainScope(redactSecrets(reason).replace(/\s+/g, ' ').trim().replace(/\.$/, '').slice(0, REASON_CAP));
}

// What a person reads when a call to the service fails: the reason the service gave, else a plain status sentence.
// REQ-596: the one sentence for a missing right: who lacks which grant on what, and how an App manager adds it.
const capabilityText = ({ identity, grant, resource, step }) => `${identity} lacks ${grant} on ${resource}; an App manager can grant it with ${step}`;

// `who` ({ identity, grant, resource, step }) names the identity a 403 refused and the grant to add.
function apiRefusalText(action, status, body, who = null) {
  const code = Number(status);
  const reason = platformReasonOf(body);
  if (code === 403) {
    const because = reason ? `${reason}. ` : '';
    if (who && !reason.includes(NO_GRANTS_ASKED)) return `go/inspire could not ${action}: ${because}${capabilityText(who)}.`;
    return `go/inspire could not ${action}: ${because}Your sign-in or the App lacks a permission it needs. `
      + 'Ask an App manager to check the grants, then try again.';
  }
  if (reason) return `go/inspire could not ${action}: ${reason}.`;
  if (code === 404) return `go/inspire could not ${action}: the service cannot find it.`;
  return `go/inspire could not ${action}: the service answered with HTTP ${code || 'an error'}. Try again, and tell an App manager if it repeats.`;
}

function logApiBody(action, status, body) {
  console.error(`${action} failed (HTTP ${status}): ${String(body || '').slice(0, 1200)}`);
}

module.exports = { NO_GRANTS_ASKED, SCOPE_REFUSED, plainScope, apiRefusalText, capabilityText, logApiBody, platformReasonOf };
