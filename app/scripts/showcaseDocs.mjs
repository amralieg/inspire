// C36-W7-02: the demo's xlsx, pptx and docx are real Office files (a viewer opens them), not zips that only look like one.
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const nm = path.join(path.dirname(fileURLToPath(import.meta.url)), '../frontend/node_modules');
const require = createRequire(import.meta.url);
const [JSZip, ExcelJS, PptxGenJS] = ['jszip', 'exceljs', 'pptxgenjs'].map((m) => require(path.join(nm, m)));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const xlsxBytes = async (sheet, rows) => {
  const book = new ExcelJS.Workbook();
  book.addWorksheet(sheet).addRows(rows);
  return Buffer.from(await book.xlsx.writeBuffer());
};
export const pptxBytes = async (titles) => {
  const deck = new PptxGenJS();
  for (const t of titles) deck.addSlide().addText(t, { x: 0.5, y: 1, w: 9, h: 1, fontSize: 28 });
  return Buffer.from(await deck.write({ outputType: 'nodebuffer' }));
};
export const docxBytes = async (paragraphs) => {
  const zip = new JSZip();
  const W = 'http://schemas.openxmlformats.org';
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${W}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${W}/package/2006/relationships"><Relationship Id="rId1" Type="${W}/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${W}/wordprocessingml/2006/main"><w:body>${paragraphs.map((p) => `<w:p><w:r><w:t>${esc(p)}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`);
  return Buffer.from(await zip.generateAsync({ type: 'uint8array' }));
};
