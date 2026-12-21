const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { maskPrivate, nameLabels } = require('../lib/redact');

// REQ-261: the full backend suite failed on a private-text leak in the build diagnostics and on the wizard showing a build button on a source refusal.
test('REQ-261 must-fail: an email, token and home path in a build error never survive the diagnostics mask', () => {
  const pat = `dapi${'0123456789abcdef'.repeat(2)}`;
  const raw = `KeyError at /home/someone/job/run.py for someone@example.org token=${pat}`;
  const masked = maskPrivate(raw, { label: nameLabels() });
  assert.doesNotMatch(masked, /someone@example\.org|dapi0123456789|\/home\/someone/);
});

test('REQ-261 must-keep: error codes and versions stay readable after the mask', () => {
  assert.equal(maskPrivate('[UNRESOLVED_COLUMN.WITH_SUGGESTION] in agent v1.5.0 at check.py: exit 1', { label: nameLabels() }),
    '[UNRESOLVED_COLUMN.WITH_SUGGESTION] in agent v1.5.0 at check.py: exit 1');
});

test('REQ-261 the wizard footer replaces the build button with the plain reason on a source refusal', () => {
  const wizard = fs.readFileSync(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'pages', 'ImplementWizard.jsx'), 'utf8');
  const at = wizard.indexOf("{stepId !== 'notebook' && !lastStep ? (");
  assert.ok(at > 0);
  const footer = wizard.slice(at, wizard.indexOf('</footer>', at));
  assert.match(footer, /sourceAccessRefused \? \(\s*<SourceRefusal/);
});
