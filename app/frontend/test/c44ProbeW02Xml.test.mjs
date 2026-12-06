// W06 harder probe of W02 SE-2: XML entities, RTL overrides, non-characters and lone surrogates in model text, in DOCX and XLSX parts.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions, EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';

const ENTITIES = '&lt;script&gt; &amp;amp; &#60;evil&#62; &#x3C;b&#x3E; &apos;q&quot; &unknown; <!ENTITY x SYSTEM "file:///etc/passwd"> &xxe;';
const RTL = '‮evil‬ ⁦x⁩ ‏‎';
const BAD_XML = 'a￾b￿c\uD800d\uDC00e\u0008f\u000Bg';
const HOSTILE = `${ENTITIES} ${RTL} ${BAD_XML}`;
const ALL_BLOCKS = ['use_case_story', 'value_story', 'value_projection', 'inspire_score', 'data_used', 'disclaimer'];
const UC = { No: 'UC-P-1', Name: HOSTILE, Statement: HOSTILE, Solution: HOSTILE, 'Business Value': HOSTILE, Sponsor: HOSTILE, Beneficiary: HOSTILE, 'Analytics Technique': HOSTILE,
  type: 'Risk', 'Business Priority Alignment': HOSTILE, 'Strategic Goals Alignment': HOSTILE, 'Tables Involved': 'a.b.c', 'High Level Design': HOSTILE,
  KPIs: [{ name: HOSTILE, unit: '%', direction: 'down' }], 'Expected Key Results': [{ statement: HOSTILE }], 'Measures of Success': [HOSTILE],
  'Financial Benefits': [HOSTILE], 'Non-Financial Benefits': [HOSTILE], domain: HOSTILE, 'Inspire Score': 8.2 };
const VALUE = { amount: 1000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: HOSTILE, yearly: [1, 2, 3].map((year) => ({ year, low: 1, likely: 2, high: 3 })) };
const model = () => buildDocModel({ businessName: HOSTILE, useCases: [UC], values: { 'UC-P-1': VALUE }, options: { ...defaultDocOptions('English'), blocks: ALL_BLOCKS } });

async function parts(blob) {
  const bytes = blob.arrayBuffer ? new Uint8Array(await blob.arrayBuffer()) : blob;
  const zip = await JSZip.loadAsync(bytes);
  const out = [];
  for (const n of Object.keys(zip.files).filter((x) => /\.xml$/.test(x))) out.push([n, await zip.file(n).async('string')]);
  return out;
}
const files = async () => {
  const theme = resolveTheme('executive', 'databricks', '', 'light');
  return [...(await parts(await buildDocx(model(), theme))).map(([n, x]) => [`docx ${n}`, x]),
    ...(await parts(await buildXlsx(model(), EXCEL_COLUMNS.map((c) => c.id)))).map(([n, x]) => [`xlsx ${n}`, x])];
};

test('W02 probe: an ampersand in model text is always escaped, so entity-looking text is shown literally (no entity expands)', async () => {
  for (const [name, xml] of await files()) {
    const bare = xml.replace(/<\?xml[^>]*\?>/, '').match(/&(?!(?:amp|lt|gt|quot|apos);|#\d+;|#x[0-9a-f]+;)/gi);
    assert.equal(bare, null, `${name}: raw ampersand`);
    assert.doesNotMatch(xml, /<!ENTITY|<!DOCTYPE/i, `${name}: DTD injected`);
  }
});

test('W02 probe: text that already spells an entity is double escaped (&lt; in the model is shown as "&lt;", not "<")', async () => {
  const hit = (await files()).filter(([, xml]) => xml.includes('&amp;lt;script&amp;gt;'));
  assert.ok(hit.length > 0, 'no part holds the double-escaped entity text');
});

test('W02 probe: no C0 control character reaches any DOCX or XLSX part', async () => {
  for (const [name, xml] of await files()) assert.equal(xml.match(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g), null, `${name}: C0 control`);
});

test('W02 probe: no XML non-character (U+FFFE, U+FFFF) reaches any DOCX or XLSX part (Word refuses the file)', async () => {
  for (const [name, xml] of await files()) assert.equal(xml.match(/[\uFFFE\uFFFF]/g), null, `${name}: non-character`);
});

test('W02 probe: no lone surrogate reaches any DOCX or XLSX part', async () => {
  for (const [name, xml] of await files()) assert.doesNotMatch(xml, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/, `${name}: lone surrogate`);
});

test('W02 probe: bidi override characters do not leave an unterminated override in a run (each text value balances)', async () => {
  for (const [name, xml] of await files()) {
    for (const text of xml.match(/>[^<>]*‮[^<>]*</g) || []) {
      const opens = (text.match(/[\u202A\u202B\u202D\u202E\u2066-\u2068]/g) || []).length;
      const closes = (text.match(/[\u202C\u2069]/g) || []).length;
      assert.ok(closes >= opens, `${name}: unbalanced bidi override in ${JSON.stringify(text.slice(0, 80))}`);
    }
  }
});
