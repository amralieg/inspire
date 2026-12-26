// REQ-646: one shared icon set for catalog, schema, table and view (as in Unity Catalog Explorer), used on every screen.
// Renders the real UcIcon (bundled with esbuild, drawn with react-dom/server) and judges the SVG it draws; the planted cases build a mutated
// UcIcon (two levels share a glyph; no table fallback) and a screen that draws its own table glyph, and the same judges must catch them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const SRC = readFileSync('src/components/UcIcon.jsx', 'utf8');
const KINDS = ['catalog', 'schema', 'table', 'view'];
const tmp = mkdtempSync(join(tmpdir(), 'req646-'));
let n = 0;

async function load(source) {
  const entry = `${source.replace(/export default function UcIcon/, 'function UcIcon')}
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
export const draw = (kind) => renderToStaticMarkup(createElement(UcIcon, { kind }));`;
  const res = await build({ stdin: { contents: entry, loader: 'jsx', resolveDir: process.cwd() }, bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' } });
  const file = join(tmp, `m${n++}.cjs`);
  writeFileSync(file, res.outputFiles[0].text);
  return createRequire(import.meta.url)(file);
}

// the icon judge: four distinct drawings, each tagged with its level, an unknown or missing kind draws the table glyph, decorative
async function judgeIcons(source) {
  const { draw } = await load(source);
  const svg = Object.fromEntries(KINDS.map((k) => [k, draw(k)]));
  const shape = (s) => s.replace(/data-uc-icon="[^"]*"/, '').replace(/\s+/g, ' ');
  const problems = [];
  if (new Set(KINDS.map((k) => shape(svg[k]))).size !== 4) problems.push('two levels share a glyph');
  for (const k of KINDS) if (!svg[k].includes(`data-uc-icon="${k}"`) || !svg[k].includes('aria-hidden="true"')) problems.push(`${k}: untagged or not decorative`);
  if (shape(draw('nonsense')) !== shape(svg.table) || shape(draw(undefined)) !== shape(svg.table)) problems.push('no table fallback');
  return problems;
}

// the screen judge: no screen draws its own table, book or view glyph from lucide-react
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const ownGlyph = (text) => /import\s*\{[^}]*\b(Table2|Table|TableProperties|Book|View)\b[^}]*\}\s*from 'lucide-react'/.test(text);
const screens = () => walk('src').filter((f) => f.endsWith('.jsx') && !f.endsWith('UcIcon.jsx'));

test('REQ-646 must-keep: the real UcIcon draws four distinct tagged glyphs and falls back to the table glyph', async () => {
  assert.deepEqual(await judgeIcons(SRC), []);
});

test('REQ-646 must-fail: a UcIcon where catalog and view share a glyph, and one without the table fallback, are caught', async () => {
  const shared = await judgeIcons(SRC.replace('view: View', 'view: Book'));
  process.stdout.write(`planted shared glyph: ${shared.join('; ')}\n`);
  assert.ok(shared.includes('two levels share a glyph'), shared.join('; '));
  const nofallback = await judgeIcons(SRC.replace('ICONS[k] || Table', 'ICONS[k] || Book'));
  process.stdout.write(`planted fallback: ${nofallback.join('; ')}\n`);
  assert.ok(nofallback.includes('no table fallback'), nofallback.join('; '));
});

test('REQ-646 must-keep and must-fail: no screen on dev draws its own level glyph; a planted screen that does is caught', () => {
  assert.deepEqual(screens().filter((f) => ownGlyph(readFileSync(f, 'utf8'))), []);
  assert.equal(ownGlyph("import { Table2, Plus } from 'lucide-react';"), true, 'the planted screen is caught');
  assert.equal(ownGlyph("import UcIcon from './UcIcon';\nimport { Plus } from 'lucide-react';"), false, 'a screen using UcIcon passes');
});
