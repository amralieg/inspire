// W06 harder probe of W02 SE-1: newline, NUL, very long and look-alike unicode identifiers through the same builders.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { splitInspireDatabase } = require('../lib/sqlInputs');
const { quotedIdent, createPlaceSql } = require('../../frontend/src/lib/tableName.js');

const outside = (sql) => sql.replace(/`(?:[^`]|``)*`/g, '').replace(/'(?:[^'\\]|\\.|'')*'/g, "''");
const stmt = (r) => (typeof r === 'string' ? r : r.sql);
const NAMES = ['a\nb', 'a\r\n`;DROP TABLE x;--', 'a\u0000b', 'a b`--', '𝔘'.repeat(5000), 'x'.repeat(100000), 'a`\nDROP TABLE t', "a'\n; DROP", 'é́'.repeat(400), '\uD800lone', 'a​b`'];

test('W02 probe: the identifier quoter keeps newline, NUL and huge names inside one identifier', () => {
  for (const name of NAMES) {
    assert.equal(outside(quotedIdent(name)), '', JSON.stringify(name.slice(0, 40)));
    assert.equal(outside(createPlaceSql(name, name)), 'CREATE SCHEMA IF NOT EXISTS .', JSON.stringify(name.slice(0, 40)));
  }
});

test('W02 probe: every table statement builder refuses or confines newline, NUL and very long names', () => {
  for (const fn of ['tableTypeStatement', 'columnsStatement', 'primaryKeysStatement', 'tableProbeStatement', 'outputAccessStatement', 'tableSwapStatement', 'quoteTable']) {
    for (const name of NAMES) {
      for (const full of [`${name}.sch.tbl`, `cat.${name}.tbl`, `cat.sch.${name}`]) {
        let got;
        try { got = I[fn](full); } catch (err) { assert.ok(err instanceof Error); continue; }
        assert.doesNotMatch(outside(stmt(got)), /DROP|--|[\n\r\u0000]/i, `${fn}(${JSON.stringify(full.slice(0, 50))})`);
      }
    }
  }
});

test('W02 probe: the inspire database split refuses newline and NUL in either part', () => {
  for (const bad of ['a\nb.sch', 'cat.s\r\nch', 'ca\u0000t.sch']) assert.equal(splitInspireDatabase(bad), null, JSON.stringify(bad));
});

test('W02 probe: the inspire database split refuses a part longer than the 255 characters a catalog or schema name can have', () => {
  for (const bad of [`${'x'.repeat(100000)}.sch`, `cat.${'y'.repeat(256)}`]) assert.equal(splitInspireDatabase(bad), null, `${bad.length} chars`);
});
