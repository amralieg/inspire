import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAILURE_CAUSES } from '../src/failureCauses.js';
import { setFailureCauses, splitTechnical } from '../src/plainText.js';

// REQ-041: the refusal card is one plain sentence; GRANT and PERMISSION_DENIED appear only under Details; the owner reads "your data
// owner", never an email, however the warehouse worded the denial.
setFailureCauses(FAILURE_CAUSES);

const OWNER = 'jane.doe@example.com';
const DENIALS = {
  'ask-the-owner-email-to-run': `[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table \`main\`.\`sales\`.\`loss\`. Ask the owner ${OWNER} to run: GRANT SELECT ON TABLE main.sales.loss TO \`sp-app\`. SQLSTATE: 42501`,
  'owner-in-parentheses': `Error: PERMISSION_DENIED: Request denied. Contact the owner (${OWNER}) or run GRANT SELECT ON TABLE main.s.t TO \`x\``,
  'table-owner-is-email': `PERMISSION_DENIED: User does not have SELECT on table main.s.t. The table owner is ${OWNER}`,
  'ask-your-data-owner-email': `PERMISSION_DENIED: no SELECT on main.s.t. Please ask your data owner (${OWNER}) to run: GRANT SELECT ON TABLE main.s.t TO \`someone@example.com\``,
};

for (const [name, raw] of Object.entries(DENIALS)) {
  test(`REQ-041 ${name}: plain sentence names no email, GRANT or error code; they sit under Details`, () => {
    const { plain, details } = splitTechnical(raw);
    assert.ok(!plain.includes('@'), `no email in: ${plain}`);
    assert.ok(!/\b(GRANT|REVOKE)\b/.test(plain), `no GRANT in: ${plain}`);
    assert.ok(!/PERMISSION_DENIED|INSUFFICIENT_PERMISSIONS|SQLSTATE/.test(plain), `no error code in: ${plain}`);
    assert.ok(!/(?:to run|or run):?\.?$/i.test(plain), `no dangling "run" in: ${plain}`);
    assert.match(plain, /your data owner/i, plain);
    assert.ok(details.length > 0, 'the raw error stays under Details');
  });
}
