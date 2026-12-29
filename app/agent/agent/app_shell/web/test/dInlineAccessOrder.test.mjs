import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const SRC = path.resolve(import.meta.dirname, '..', 'src');
const ACCESS = { tables: [{ full_name: 'main.sch.tbl', grants: ['GRANT SELECT ON TABLE main.sch.tbl TO `app`'] }], sql: 'GRANT SELECT ON TABLE main.sch.tbl TO `app`' };
const WAITING = { tables: ['main.sch.tbl'], owners: ['data-eng'], access: ACCESS };

const renderCompactWith = async (mutate) => {
  const copy = path.join(SRC, '__dinline_order_PermissionDialog.jsx');
  fs.writeFileSync(copy, mutate(fs.readFileSync(path.join(SRC, 'PermissionDialog.jsx'), 'utf8')));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dinline-order-')), 'r.mjs');
  try {
    await build({ bundle: true, write: true, outfile: out, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent',
      banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
      stdin: { resolveDir: SRC, loader: 'jsx', contents: `import { renderToStaticMarkup } from 'react-dom/server';
        import P from './__dinline_order_PermissionDialog.jsx';
        export const html = renderToStaticMarkup(<P found={${JSON.stringify(ACCESS)}} reason="r" inline />);` } });
  } finally { fs.rmSync(copy, { force: true }); }
  return (await import(pathToFileURL(out).href)).html;
};

const orderOk = (html) => {
  const request = html.indexOf('data-request-access');
  const advanced = html.indexOf('data-permission-advanced');
  const sql = html.indexOf('data-permission-statements');
  const details = html.slice(advanced, html.indexOf('>', advanced));
  return request > -1 && request < advanced && advanced < sql && !/\bopen\b/.test(details);
};

test('D-INLINE: the compact access component puts Request access first and the SQL inside the closed Advanced section', async () => {
  const html = await renderCompactWith((s) => s);
  assert.match(html, /perm-dialog-inline/);
  assert.ok(orderOk(html), html);
});

test('D-INLINE must-fail: Advanced forced open before the button, or the SQL moved above Request access, is caught', async () => {
  assert.ok(!orderOk(await renderCompactWith((s) => s.replace('open={advancedOpen}', 'open={true}'))));
});
