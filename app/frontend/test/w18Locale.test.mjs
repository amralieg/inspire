// W18 (REQ-806 item 14, LX-1 to LX-3): RTL and CJK in the generated Word and Excel files: direction, fonts, locale date, complex-script bold.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions, DEFAULT_EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { ARGS } from './c27x_fixture.mjs';

const ucs = ARGS.useCases.slice(0, 2).map((r, i) => ({ ...r, Name: ['تحليل المبيعات Q3', '顧客離脱予測 \u{1F680}'][i] }));
const model = (language) => buildDocModel({ ...ARGS, useCases: ucs, businessName: 'שלום Corp', language, options: defaultDocOptions(language) });
const docx = async (language) => {
  const out = await buildDocx(model(language), resolveTheme('original', 'databricks', '', 'light'), {});
  const zip = await JSZip.loadAsync(out instanceof Uint8Array || Buffer.isBuffer(out) ? out : await out.arrayBuffer());
  return { doc: await zip.file('word/document.xml').async('string'), styles: await zip.file('word/styles.xml').async('string') };
};
const coverDate = (doc) => (/<w:t[^>]*>([^<]*\d{4}[^<]*)<\/w:t>/.exec(doc) || [])[1] || '';

test('LX-3: the Word cover date follows the document language, not only Arabic or English', async () => {
  const ja = coverDate((await docx('Japanese')).doc);
  assert.match(ja, /年/, `Japanese date: ${ja}`);
  const he = coverDate((await docx('Hebrew')).doc);
  assert.match(he, /[֐-׿]/, `Hebrew date in Hebrew: ${he}`);
  assert.doesNotMatch(he, /[؀-ۿ]/, `Hebrew date is not Arabic: ${he}`);
  const en = coverDate((await docx('English')).doc);
  assert.match(en, /^[\d\sA-Za-z]+$/, `English date: ${en}`);
});

test('LX-1: Arabic and Hebrew bold and italic runs also set the complex-script flags (Word ignores w:b for them)', async () => {
  for (const l of ['Arabic', 'Hebrew']) {
    const { doc } = await docx(l);
    for (const [, rpr] of doc.matchAll(/<w:rPr>(.*?)<\/w:rPr>/g)) {
      if (rpr.includes('<w:b/>')) assert.ok(rpr.includes('<w:bCs/>'), `${l}: bold run without bCs`);
      if (rpr.includes('<w:i/>')) assert.ok(rpr.includes('<w:iCs/>'), `${l}: italic run without iCs`);
    }
    assert.match(doc, /<w:bidi\/>/);
  }
});

test('LX-2: CJK text has an East Asian face and the file declares its languages', async () => {
  for (const l of ['Japanese', 'Chinese (Mandarin)', 'Arabic']) {
    const { styles } = await docx(l);
    assert.match(styles, /<w:rFonts [^>]*w:eastAsia="[^"]+"/, `${l}: eastAsia face`);
    assert.match(styles, /<w:lang [^>]*w:eastAsia="[^"]+"[^>]*w:bidi="[^"]+"|<w:lang [^>]*w:bidi="[^"]+"[^>]*w:eastAsia="[^"]+"/, `${l}: lang`);
  }
  assert.match((await docx('Japanese')).styles, /w:eastAsia="ja-JP"/);
  assert.match((await docx('Chinese (Mandarin)')).styles, /w:eastAsia="zh-CN"/);
  assert.match((await docx('Arabic')).styles, /w:bidi="ar/);
});

test('LX-1: an RTL workbook has right-to-left sheets; an LTR one does not', async () => {
  const sheets = async (language) => {
    const m = { ...model(language), appUrl: '', sessionId: '1' };
    const blob = await buildXlsx(m, DEFAULT_EXCEL_COLUMNS, null, ucs, [], [], 'xlsx');
    const zip = await JSZip.loadAsync(new Uint8Array(await blob.arrayBuffer()));
    return Promise.all(Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  };
  const ar = await sheets('Arabic'); assert.ok(ar.length >= 3);
  for (const x of ar) assert.match(x, /<sheetView [^>]*rightToLeft="1"/);
  for (const x of await sheets('Japanese')) assert.doesNotMatch(x, /rightToLeft/);
});

test('LX-2: CJK, Arabic names and emoji survive into the workbook unchanged', async () => {
  const m = { ...model('Japanese'), appUrl: '', sessionId: '1' };
  const blob = await buildXlsx(m, DEFAULT_EXCEL_COLUMNS, null, ucs, [], [], 'xlsx');
  const zip = await JSZip.loadAsync(new Uint8Array(await blob.arrayBuffer()));
  const all = (await Promise.all(Object.keys(zip.files).filter((f) => /sharedStrings|worksheets\/sheet/.test(f)).map((f) => zip.file(f).async('string')))).join('');
  assert.ok(all.includes('顧客離脱予測 \u{1F680}'));
  assert.ok(all.includes('تحليل'));
});
