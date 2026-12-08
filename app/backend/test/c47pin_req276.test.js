// REQ-276 (c47 pin): a GRANT statement reaches the screen only inside the Permission Required dialog payload, never in prose
// (implementWizard.js, recommended.js, the UC permission error text), so the customer-jargon gate's grant_statement term stays green.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const APP = path.join(__dirname, '..', '..');
const SRC = path.join(APP, 'frontend', 'src');
const spec = JSON.parse(fs.readFileSync(path.join(APP, 'agent', 'tests', 'fixtures', 'customer_jargon_terms.json'), 'utf8'));
const grantTerm = spec.terms.find((t) => t.id === 'grant_statement');
const GRANT = new RegExp(grantTerm.pattern, grantTerm.flags);
const MARK = new RegExp(spec.dialog_marker);
const { ownSchemaFallbackNote, ownSchemaGrantPermission } = require('../../frontend/src/lib/implementWizard.js');
const { interpretUcPermissionError } = require('../../frontend/src/lib/ucPermissionErrors.js');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name))
  : /\.jsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));

test('REQ-276: the grant_statement term is a dialog-only term', () => {
  assert.equal(grantTerm.dialog_exempt, true);
  assert.ok(GRANT.test('GRANT SELECT ON TABLE `a`.`b`.`c` TO `x`'));
});

test('REQ-276: no frontend line with a GRANT statement in a string or JSX text lacks the Permission Required marker', () => {
  const hits = walk(SRC).flatMap((file) => fs.readFileSync(file, 'utf8').split('\n').map((line, i) => ({ line, i }))
    .filter(({ line }) => !/^\s*(\/\/|\*|\/\*)/.test(line) && GRANT.test(line) && !MARK.test(line))
    // a regex or SQL parser that reads GRANT lines is code, not copy: only quoted literals with a space or JSX text are copy
    .filter(({ line }) => /(['"`])[^'"`\n]*\bGRANT\s+[A-Z]+\b[^'"`\n]*\s[^'"`\n]*\1|>[^<>{}]*\bGRANT\b[^<>{}]*</.test(line)
      && !/\/\^?GRANT|\.test\(|\.exec\(|startsWith\(|\.match\(/.test(line))
    .map(({ i }) => `${path.relative(APP, file)}:${i + 1}`));
  assert.deepEqual(hits, []);
});

test('REQ-276: the own-schema note is prose without GRANT; the statement goes in the dialog payload', () => {
  const note = ownSchemaFallbackNote('main', 'sp@example.com');
  assert.ok(!/\bGRANT\b/.test(note), note);
  assert.match(note, /Permission Required/);
  const perm = ownSchemaGrantPermission('main', 'me@example.com');
  assert.equal(perm.statements.length, 1);
  assert.match(perm.statements[0], /^GRANT CREATE SCHEMA ON CATALOG `main` TO `me@example.com`$/);
});

test('REQ-276: the UC permission error text never writes a GRANT itself', () => {
  const r = interpretUcPermissionError('PERMISSION_DENIED: User does not have USE CATALOG on Catalog main', { inspireDatabase: 'main._inspire', context: 'launch' });
  assert.equal(r.isPermissionIssue, true);
  assert.ok(!/\bGRANT\b/.test([r.userMessage, r.adminEmailText, ...r.adminBullets].join('\n')));
});
