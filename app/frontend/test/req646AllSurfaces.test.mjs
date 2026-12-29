import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const TABLE_LIKE = /\b(Table2|Table|TableProperties|TableCells|Grid3x3|Grid3X3|Sheet|Book|View)\b/;
const lucideNames = (src) => [...src.matchAll(/import\s*\{([^}]*)\}\s*from 'lucide-react'/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]));
const ownGlyph = (src) => lucideNames(src).filter((n) => TABLE_LIKE.test(n) && n === n.match(TABLE_LIKE)[0]);

const all = walk('src').filter((f) => /\.(jsx|js)$/.test(f) && !f.endsWith('UcIcon.jsx'));
const surfaces = {
  data: all.filter((f) => /TableBrowser|ScopeStep|ClassifyTreeStep|CatalogGrid|ImplementWizard|DataManagement|ScopeSettings|LaunchPage/.test(f)),
  runs: all.filter((f) => /\/(RunsPage|RunPage|MonitorPage)\.jsx$/.test(f)),
  exports: all.filter((f) => f.includes('/docgen/') || /docView\.js$/.test(f)),
};

test('REQ-646 the Data, Runs and export surfaces were found', () => {
  for (const [k, v] of Object.entries(surfaces)) assert.ok(v.length >= 2, `${k}: ${v.length} files`);
});

for (const [name, files] of Object.entries(surfaces)) {
  test(`REQ-646 ${name}: no file imports its own table, book or view glyph from lucide-react`, () => {
    const own = files.flatMap((f) => ownGlyph(readFileSync(f, 'utf8')).map((n) => `${f}: ${n}`));
    assert.deepEqual(own, []);
  });
}

test('REQ-646 the Data surface draws catalog, schema and table through UcIcon', () => {
  const via = surfaces.data.filter((f) => /<UcIcon\b/.test(readFileSync(f, 'utf8')));
  for (const f of ['TableBrowser', 'ScopeStep', 'ClassifyTreeStep', 'CatalogGrid']) assert.ok(via.some((p) => p.includes(f)), f);
});

test('REQ-646 the judge catches a planted screen with its own table glyph and keeps a clean one', () => {
  assert.deepEqual(ownGlyph("import { Table2, Plus } from 'lucide-react';"), ['Table2']);
  assert.deepEqual(ownGlyph("import { Sheet as S } from 'lucide-react';"), ['Sheet']);
  assert.deepEqual(ownGlyph("import { ListChecks, Plus } from 'lucide-react';\nimport UcIcon from './UcIcon.jsx';"), []);
});
