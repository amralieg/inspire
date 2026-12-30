const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const APP = path.join(__dirname, '..', '..');
const PAGES = path.join(APP, 'agent', 'agent', 'app_shell', 'web', 'src');
const DOCGEN = path.join(APP, 'frontend', 'src', 'lib', 'docgen');
const spec = JSON.parse(fs.readFileSync(path.join(APP, 'agent', 'tests', 'fixtures', 'customer_jargon_terms.json'), 'utf8'));
const TERMS = spec.terms.map((term) => ({ id: term.id, re: new RegExp(term.pattern, term.flags), exempt: term.dialog_exempt }));
const DIALOG = new RegExp(spec.dialog_marker);
const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\\n]|\\.)*)`/g;
const JSX_TEXT = />([^<>{}]*[A-Za-z][^<>{}]*)</g;

const jargonIn = (text, dialog = false) => TERMS.filter((t) => t.re.test(text) && !(t.exempt && dialog)).map((t) => t.id);

function copyOf(source) {
  return source.split('\n').flatMap((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line) || /\b(console\.|logger\.)/.test(line)) return [];
    const dialog = DIALOG.test(line);
    const texts = [...line.matchAll(LITERAL)].map((m) => (m[1] ?? m[2] ?? m[3] ?? '').replace(/\$\{[^}]*\}/g, ' ')).filter((t) => /\s/.test(t));
    return [...texts, ...[...line.matchAll(JSX_TEXT)].map((m) => m[1])].map((text) => ({ line: i + 1, text, dialog }));
  });
}

const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' ? [] : files(path.join(dir, e.name))) : /\.jsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));
const grep = (dir) => files(dir).flatMap((file) => copyOf(fs.readFileSync(file, 'utf8')).flatMap(({ line, text, dialog }) => jargonIn(text, dialog).map((id) => `${path.relative(APP, file)}:${line} [${id}] ${text.trim().slice(0, 100)}`)));

test('REQ-059 detector: the row example is flagged, plain copy is not', () => {
  assert.deepEqual(jargonIn('Revenue (AI Enhanced Discovery reads it)'), ['mode_name_on_run_output']);
  assert.deepEqual(jargonIn('Revenue (Discovery reads it)'), []);
});

test('REQ-059 grep: no generated page or document text carries an internal term, run-output terms included', () => {
  assert.ok(files(PAGES).length > 10);
  assert.deepEqual(grep(PAGES), []);
  assert.deepEqual(grep(DOCGEN), []);
});

test('REQ-059 grep bites: a page that says the row example is caught', () => {
  assert.ok(copyOf("const note = 'Revenue (AI Enhanced Discovery reads it)';").some(({ text }) => jargonIn(text).length));
});
