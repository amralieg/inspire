import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pdfPageCount, pdfFailures } from '../walk668.mjs';

const pdf = (n) => Buffer.from(`%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n2 0 obj << /Type /Pages /Count ${n} /Kids [] >> endobj\n` + Array.from({ length: n }, () => '<< /Type /Page /Parent 2 0 R >>').join('\n'), 'latin1');

test('REQ-668: the page count is read from the page tree, not from the page objects of /Pages', () => {
  assert.equal(pdfPageCount(pdf(7)), 7);
  assert.equal(pdfPageCount(Buffer.from('%PDF-1.4 << /Type /Page >> << /Type /Page >>')), 2);
  assert.equal(pdfPageCount(Buffer.from('not a pdf')), 0);
});
test('REQ-668: 2 domains, 5 use cases and 4 fixed pages = 13 pages passes; a spilled use case or a missing summary fails', () => {
  assert.deepEqual(pdfFailures({ pages: 13, domains: 2, useCases: 5 }), []);
  assert.match(pdfFailures({ pages: 12 + 8, domains: 2, useCases: 5 })[0], /fixed pages/);
  assert.match(pdfFailures({ pages: 9, domains: 2, useCases: 5 })[0], /fewer than cover/);
  assert.deepEqual(pdfFailures({ pages: 0, domains: 2, useCases: 5 }), ['no pages found in the PDF']);
  assert.ok(pdfFailures({ pages: 13, domains: 0, useCases: 5 }).length);
});
