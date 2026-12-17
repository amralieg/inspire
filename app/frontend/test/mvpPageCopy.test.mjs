// REQ-017, REQ-059: the MVP (Build) page copy stays short and carries no internal term.
// Guard: no paragraph over MAX_WORDS words (two lines) and no run id, stage, lane or gate word in customer copy.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const FILES = ['pages/ImplementPage.jsx', 'components/MvpProgress.jsx'];
export const MAX_WORDS = 32;
// Paragraphs a decided UI test pins by their opening words; these may stay longer.
const PINNED_LONG = [/^go\/inspire deletes the MVP notebook/];
const JARGON = /\b(lanes?|gates?|run ids?|run_id|session ids?|job ids?|stage \d+|batch \d+|REQ-\d+|orchestrator|pipeline)\b/i;
const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\\n]|\\.)*)`/g;

export function paragraphs(source) {
  return [...source.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]
    .replace(/\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, ' x ').replace(/<[^>]+>/g, ' ').replace(/&apos;/g, "'").replace(/\s+/g, ' ').trim());
}
export function copyLiterals(source) {
  const out = [];
  for (const line of source.split('\n')) {
    if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line) || /\b(className|import|require)\b/.test(line)) continue;
    for (const m of line.matchAll(LITERAL)) {
      const t = (m[1] ?? m[2] ?? m[3] ?? '').replace(/\$\{[^}]*\}/g, ' ').trim();
      if (/^[A-Z][^\s]*\s+\S/.test(t)) out.push(t);
    }
  }
  return out;
}
export const tooLong = (texts) => texts.filter((t) => t.split(/\s+/).length > MAX_WORDS && !PINNED_LONG.some((re) => re.test(t)));
export const jargonIn = (texts) => texts.filter((t) => JARGON.test(t));

const sources = FILES.map((f) => fs.readFileSync(path.join(SRC, f), 'utf8'));

test('REQ-017: no MVP page paragraph runs past two lines', () => {
  assert.deepEqual(tooLong(sources.flatMap(paragraphs)), []);
});

test('REQ-059: MVP page copy has no run id, stage, lane or gate word', () => {
  assert.deepEqual(jargonIn(sources.flatMap((s) => [...paragraphs(s), ...copyLiterals(s)])), []);
});

test('guard catches planted bad copy (must-fail) and keeps clean copy (must-keep)', () => {
  const longP = `<p>${'word '.repeat(MAX_WORDS + 5)}</p>`;
  assert.equal(tooLong(paragraphs(longP)).length, 1);
  assert.equal(jargonIn(copyLiterals("const a = 'Build failed in lane 3, see run id 42';")).length, 1);
  assert.deepEqual(tooLong(paragraphs('<p>Built and ready to use.</p>')), []);
  assert.deepEqual(jargonIn(copyLiterals("const a = 'Built and ready to use';")), []);
});

// REQ-017 header: the Build page header is one title and one short subtitle; the summary card adds one title and one line.
test('REQ-017: Build page header carries one title and one short subtitle, no extra meta', () => {
  const src = sources[0];
  const header = src.slice(src.indexOf('function PageHeader('), src.indexOf('function PageHeader(') + 1200);
  assert.equal((header.match(/<UiPageHeader\b/g) || []).length, 1);
  assert.equal((header.match(/\btitle=/g) || []).length, 1);
  assert.equal((header.match(/\bsubtitle=/g) || []).length, 1);
  assert.ok(!/\b(meta|description|badge)=/.test(header.split('actions=')[0]));
  const sub = /const subtitle = '([^']*)'/.exec(header)[1];
  assert.ok(sub.split(/\s+/).length <= 8, sub);
  const summary = src.slice(src.indexOf('aria-label="Build summary" className={PANEL_CLASS}>\n      <div'), src.indexOf('aria-label="Build summary" className={PANEL_CLASS}>\n      <div') + 900);
  assert.equal((summary.match(/<h2\b/g) || []).length, 1);
  assert.equal((summary.match(/line-clamp-1/g) || []).length, 1);
});
