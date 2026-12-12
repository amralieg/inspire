// REQ-358: the repo CLAUDE.md carries the rule that release notes are very brief and never mention billing or usage tags,
// so anyone who gets the code gets the rule.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const rulesFile = process.env.REQ358_CLAUDE_MD || path.join(__dirname, '..', '..', '..', 'CLAUDE.md');

test('CLAUDE.md says release notes are very brief and never mention billing or usage tags (REQ-358)', () => {
  const text = fs.readFileSync(rulesFile, 'utf8');
  const rule = text.split('\n').find((l) => /release notes are very brief/i.test(l));
  assert.ok(rule, 'CLAUDE.md has no "Release notes are very brief" rule');
  assert.match(rule, /never mention billing or usage tags/i);
});
