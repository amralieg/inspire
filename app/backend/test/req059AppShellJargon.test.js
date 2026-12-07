// REQ-059 (generated App): the same gate over the App shell's own pages. Customer copy never carries an internal term (run bookkeeping numbers, prompt keys, Inspire's own tables, log tags,
// and the discovery mode name on run output). The term list is shared with the notebook gate (agent/tests/unit/customer_jargon_test.py).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const APP = path.join(__dirname, '..', '..');
const SRC = path.join(APP, 'agent', 'agent', 'app_shell', 'web', 'src');
const spec = JSON.parse(fs.readFileSync(path.join(APP, 'agent', 'tests', 'fixtures', 'customer_jargon_terms.json'), 'utf8'));
const TERMS = spec.terms.map((term) => ({ ...term, re: new RegExp(term.pattern, term.flags) }));
const RUN_OUTPUT = new Set();
// REQ-131, REQ-137, REQ-260: the GRANT SQL the Permission Required dialog copies is the one sanctioned way a GRANT reaches the screen.
// A producer whose statements go to that dialog marks its line with dialog_marker; a dialog_exempt term is not copy on a marked line only.
const DIALOG = new RegExp(spec.dialog_marker);
// A literal that is SQL is code, never copy. Copy is any literal with a space, plus JSX text.
const SQL = /^\s*(SELECT|INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|WITH|SHOW|DESCRIBE)\b|\bFROM\b/i;
const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\\n]|\\.)*)`/g;
const JSX_TEXT = />([^<>{}]*[A-Za-z][^<>{}]*)</g;

function customerTexts(source) {
  const out = [];
  source.split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    const dialog = DIALOG.test(line);
    for (const m of line.matchAll(LITERAL)) {
      const text = (m[1] ?? m[2] ?? m[3] ?? '').replace(/\$\{[^}]*\}/g, ' ');
      if (/\s/.test(text) && !SQL.test(text)) out.push({ line: i + 1, text, dialog });
    }
    for (const m of line.matchAll(JSX_TEXT)) out.push({ line: i + 1, text: m[1], dialog });
  });
  return out;
}

// The terms that copy text trips. A dialog_exempt term does not trip on a line that hands its SQL to the Permission Required dialog.
function termsTripped(text, dialog) {
  return TERMS.filter((term) => term.re.test(text) && !(term.dialog_exempt && dialog));
}

function sources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sources(full);
    return /\.jsx?$/.test(entry.name) ? [full] : [];
  });
}

test('REQ-059: no customer copy in the generated App shell carries an internal term', () => {
  const hits = sources(SRC).flatMap((file) => customerTexts(fs.readFileSync(file, 'utf8')).flatMap(({ line, text, dialog }) => termsTripped(text, dialog)
    .filter((term) => term.scope !== 'run_output')
    .map((term) => `${path.relative(APP, file)}:${line} [${term.id}] ${text.trim().slice(0, 100)}`)));
  assert.deepEqual(hits, []);
});

test('REQ-059: positive control, the gate catches an internal term in app shell copy', () => {
  assert.ok(customerTexts("const m = 'Open __inspire_session now';").some(({ text, dialog }) => termsTripped(text, dialog).length));
});
