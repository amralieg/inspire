// REQ-059: the App shell's customer copy never carries an internal term. The term list is the one the existing jargon gate
// (backend/test/customerJargon.test.js) reads, imported from the shared fixture, not copied.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHELL = path.join(HERE, '..', '..');
const spec = JSON.parse(readFileSync(path.join(SHELL, '..', '..', 'tests', 'fixtures', 'customer_jargon_terms.json'), 'utf8'));
const TERMS = spec.terms.map((term) => ({ ...term, re: new RegExp(term.pattern, term.flags) }));
const DIALOG = new RegExp(spec.dialog_marker);
const SQL = /^\s*(SELECT|INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|WITH|SHOW|DESCRIBE)\b|\bFROM\b/i;
const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\\n]|\\.)*)`/g;
const JSX_TEXT = />([^<>{}]*[A-Za-z][^<>{}]*)</g;
const LOG = /\b(console\.|logger\.|logging\.|log\(|log_print|print\()/;

function copyTexts(source, jsx) {
  const out = [];
  source.split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|#|\*|\/\*)/.test(line) || LOG.test(line)) return;
    const dialog = DIALOG.test(line);
    for (const m of line.matchAll(LITERAL)) {
      const text = (m[1] ?? m[2] ?? m[3] ?? '').replace(/\$\{[^}]*\}/g, ' ');
      if (/\s/.test(text) && !SQL.test(text)) out.push({ line: i + 1, text, dialog });
    }
    if (jsx) for (const m of line.matchAll(JSX_TEXT)) out.push({ line: i + 1, text: m[1], dialog });
  });
  return out;
}

const files = (dir, ext) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name), ext) : ext.test(e.name) ? [path.join(dir, e.name)] : []));

function hits(list, jsx) {
  return list.flatMap((file) => copyTexts(readFileSync(file, 'utf8'), jsx).flatMap(({ line, text, dialog }) => TERMS
    .filter((term) => term.re.test(text) && !(term.dialog_exempt && dialog))
    .map((term) => `${path.relative(SHELL, file)}:${line} [${term.id}] ${text.trim().slice(0, 140)}`)));
}

test('the shared term list loads and catches the rc7 strings (positive control)', () => {
  assert.ok(TERMS.length >= 5);
  const sample = "const note = 'AI Enhanced Discovery reads it';";
  const caught = (src, jsx) => copyTexts(src, jsx).some(({ text }) => TERMS.some((term) => term.re.test(text)));
  assert.equal(caught(sample, false), true, 'the mode name in a literal is caught');
  assert.equal(caught('<p>AI Enhanced Discovery reads it</p>', true), true, 'the mode name in JSX text is caught');
  assert.equal(caught("const note = 'Discovery reads it';", false), false, 'plain words pass (must-keep)');
});

test('no App shell web copy carries an internal term', () => {
  assert.deepEqual(hits(files(path.join(SHELL, 'web', 'src'), /\.jsx?$/), true), []);
});

test('no generated document text (PDF, PPTX, Word, Excel, infographic) carries an internal term', () => {
  const docgen = path.join(SHELL, '..', '..', '..', 'frontend', 'src', 'lib', 'docgen');
  assert.deepEqual(hits(files(docgen, /\.js$/), false).map((h) => h.replace(/^.*?(docgen)/, '$1')), []);
});

const AUTHOR_FACING = new Set(['companion', 'internal_object', 'log_tag', 'error_code']);

test('no App shell server copy carries an internal term that is never author-facing', () => {
  const kept = TERMS.filter((term) => !AUTHOR_FACING.has(term.id));
  const found = files(path.join(SHELL, 'server'), /\.py$/).flatMap((file) => copyTexts(readFileSync(file, 'utf8'), false)
    .flatMap(({ line, text, dialog }) => kept.filter((term) => term.re.test(text) && !(term.dialog_exempt && dialog))
      .map((term) => `${path.relative(SHELL, file)}:${line} [${term.id}] ${text.trim().slice(0, 140)}`)));
  assert.deepEqual(found, []);
  const planted = copyTexts("note = 'AI Enhanced Discovery reads it'", false);
  assert.equal(planted.some(({ text }) => kept.some((term) => term.re.test(text))), true, 'a planted mode name is caught');
});
