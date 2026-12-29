import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const SRC = path.resolve(import.meta.dirname, '..', 'src');
const T = [{ name: 'main.s.t', owner: 'data-eng', grants: ['SELECT'] }];
const STATES = {
  grant: { tables: T, you_can_grant: true, can_grant: true, sql: 'GRANT SELECT ON main.s.t TO `app`' },
  copy: { tables: T, you_can_grant: false, can_grant: true, sql: 'GRANT SELECT ON main.s.t TO `app`' },
  check: { tables: T, you_can_grant: false, can_grant: false, sql: '' },
};

const render = async (mutate = (s) => s) => {
  const copy = path.join(SRC, '__req082_ui.jsx');
  fs.writeFileSync(copy, mutate(fs.readFileSync(path.join(SRC, 'ui.jsx'), 'utf8')));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'req082-')), 'r.mjs');
  try {
    await build({ bundle: true, write: true, outfile: out, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent',
      banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
      stdin: { resolveDir: SRC, loader: 'jsx', contents: `import { renderToStaticMarkup } from 'react-dom/server';
        import { AccessActions } from './__req082_ui.jsx';
        const states = ${JSON.stringify(STATES)};
        export const html = Object.fromEntries(Object.entries(states).map(([k, access]) => [k, renderToStaticMarkup(<AccessActions access={access} />)]));` } });
  } finally { fs.rmSync(copy, { force: true }); }
  return (await import(pathToFileURL(out).href)).html;
};
const primaries = (html) => [...html.matchAll(/<button[^>]*class="btn btn--pri"[^>]*>([^<]*)<\/button>/g)].map((m) => m[1]);

test('REQ-082 the rendered Access card shows exactly one primary action: grant when the person can, else copy the SQL, else check again', async () => {
  const html = await render();
  assert.deepEqual(primaries(html.grant), ['Grant access with my permissions']);
  assert.deepEqual(primaries(html.copy), ['Copy the grant SQL']);
  assert.deepEqual(primaries(html.check), ['Check again']);
});

test('REQ-082 must-fail: a card that styles every action as primary is caught', async () => {
  const html = await render((s) => s.replace("const look = (name) => (primary === name ? 'btn btn--pri' : 'btn');", "const look = () => 'btn btn--pri';"));
  assert.notDeepEqual(primaries(html.grant), ['Grant access with my permissions']);
  assert.ok(primaries(html.grant).length > 1);
});
