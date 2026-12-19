import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkdocsexport404.mjs';
const ok = '<div data-doc-file="a"><button>Download deck</button></div>';
dryRunSuite(test, assert, spec, ok, [
  ['a documents route answered 404', ok, { dl: ['404 /api/docs/export'] }], ['no document is listed', '<p>No documents</p>'], ['no route answered 200', ok, { dl: [] }],
], { session: '1', dl: ['200 /api/docs/export'] });
// REQ-0859: the walk must open the Documents panel before it looks for a saved document (it used to click only the Overview tab and never reached the file list).
import { openDocumentsPanel } from '../walkdocsexport404.mjs';
import { launch } from './dryRun.mjs';
test('C66-DOCS-EXPORT404: steps open the Documents panel and wait for a saved file row', async () => {
  const page = await (await (await launch()).newContext()).newPage();
  page.setDefaultTimeout(1500);
  await page.setContent('<button data-overview-panel="story">Story</button><button data-overview-panel="documents" onclick="document.body.insertAdjacentHTML(\'beforeend\',\'<div data-doc-file=a><button aria-label=\\\'Download a\\\'>Download</button></div>\')">Documents</button><button>Download Catalog</button>');
  await openDocumentsPanel(page);
  assert.equal(await page.locator('[data-doc-file]').count(), 1);
  await page.close();
});
