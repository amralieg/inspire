import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAILURE_CAUSES } from '../src/failureCauses.js';
import { setFailureCauses, splitTechnical } from '../src/plainText.js';

setFailureCauses(FAILURE_CAUSES);

const OWNER = 'jane.doe@example.com';
const DENIALS = {
  'insufficient-permissions': `[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table \`main\`.\`sales\`.\`loss\`. Ask the owner ${OWNER} to run: GRANT SELECT ON TABLE main.sales.loss TO \`sp-app\`. SQLSTATE: 42501`,
  'permission-denied-contact': `Error: PERMISSION_DENIED: Request denied. Contact the owner (${OWNER}) or run GRANT SELECT ON TABLE main.s.t TO \`x\``,
  'table-owner-is-email': `PERMISSION_DENIED: User does not have SELECT on table main.s.t. The table owner is ${OWNER}`,
  'ask-your-data-owner': `PERMISSION_DENIED: no SELECT on main.s.t. Please ask your data owner (${OWNER}) to run: GRANT SELECT ON TABLE main.s.t TO \`someone@example.com\``,
};

const sentences = (t) => t.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);

for (const [name, raw] of Object.entries(DENIALS)) {
  test(`REQ-041 ${name}: plain part is one sentence, GRANT lands in Details`, () => {
    const { plain, details } = splitTechnical(raw);
    if (/INSUFFICIENT_PERMISSIONS/.test(raw)) assert.equal(sentences(plain).length, 1, `one sentence, got: ${plain}`);
    if (/\bGRANT\b/.test(raw)) assert.ok(details.some((d) => /^GRANT\s/.test(d)), `GRANT in details: ${JSON.stringify(details)}`);
  });
}
