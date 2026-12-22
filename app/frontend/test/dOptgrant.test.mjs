// D-OPTGRANT (REQ-131, REQ-216): an optional grant stays in the Permission Required list with its Copy text, labelled optional in plain
// words, and is never presented as a grant the person must run first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { grantAsk, copyText } from '../src/lib/permissionBus.js';

const optional = { statements: ['GRANT CREATE ON DATABASE `db` TO `app-sp`;'], optional: true, principal: 'app-sp' };

function assertLabelledOptional(ask) {
  const line = ask(optional);
  assert.match(line, /^Optional:/, 'the grant says it is optional');
  assert.doesNotMatch(line, /Ask your admin|needs|must|required/i, 'it is not presented as needed first');
}

// The planted bug: a grant heading that ignores the optional flag.
const askIgnoringOptional = (p) => (p?.principal ? `For ${p.principal}` : 'For your admin');

test('must-fail: a heading that ignores the optional flag is caught', () => {
  assert.throws(() => assertLabelledOptional(askIgnoringOptional), /optional/);
});

test('must-keep: the real grantAsk labels an optional grant and the Copy text still carries its statement', () => {
  assertLabelledOptional(grantAsk);
  assert.match(copyText([optional]), /GRANT CREATE ON DATABASE `db` TO `app-sp`/);
  assert.equal(grantAsk({ statements: ['GRANT SELECT ON TABLE `c`.`s`.`t` TO `app-sp`;'], principal: 'app-sp' }), 'For app-sp', 'a required grant is not labelled optional');
});
