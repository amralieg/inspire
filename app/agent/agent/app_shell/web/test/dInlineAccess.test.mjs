// D-INLINE (REQ-313): an access problem inside an Agentic App or Genie answer shows the same WaitingForAccess component in its compact inline form,
// not a full-screen modal over the chat. Renders the real component to HTML; the must-fail renders a copy whose compact flag no longer reaches the dialog.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const SRC = path.resolve(import.meta.dirname, '..', 'src');
const WAITING = { tables: ['main.sch.tbl'], owners: ['data-eng'], detail: 'No access to main.sch.tbl' };

// Bundles an entry that server-renders the given WaitingForAccess source (the real file, or a mutated copy of it placed beside it).
const renderWith = async (mutate) => {
  const copy = path.join(SRC, `__dinline_WaitingForAccess.jsx`);
  const real = fs.readFileSync(path.join(SRC, 'WaitingForAccess.jsx'), 'utf8');
  fs.writeFileSync(copy, mutate(real));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dinline-')), 'r.mjs');
  try {
    await build({ bundle: true, write: true, outfile: out, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent', banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
      stdin: { resolveDir: SRC, loader: 'jsx', contents: `import { renderToStaticMarkup } from 'react-dom/server';
        import W from './__dinline_WaitingForAccess.jsx';
        export const compact = renderToStaticMarkup(<W waiting={${JSON.stringify(WAITING)}} compact />);
        export const full = renderToStaticMarkup(<W waiting={${JSON.stringify(WAITING)}} />);` } });
  } finally { fs.rmSync(copy, { force: true }); }
  return import(pathToFileURL(out).href);
};

const MODAL = /perm-dialog-backdrop|role="dialog"/;

test('D-INLINE must-keep: the compact access component renders inline with no backdrop or dialog role; the page form stays a dialog', async () => {
  const r = await renderWith((s) => s);
  assert.match(r.compact, /perm-dialog-inline/);
  assert.doesNotMatch(r.compact, MODAL, 'compact is inline, not a modal');
  assert.match(r.full, MODAL, 'the full-page form is unchanged');
});

test('D-INLINE must-fail: a component whose compact flag stops reaching the dialog renders the modal and the guard sees it', async () => {
  const r = await renderWith((s) => s.replace('inline={compact}', 'inline={false}'));
  assert.match(r.compact, MODAL, 'the mutated component covers the chat with a modal');
});

test('D-INLINE call sites: the Agentic App confirm and the Genie answer pass compact', () => {
  for (const [file, re] of [['AgentParts.jsx', /<WaitingForAccess [^>]*\bcompact\b/], ['Genie.jsx', /<WaitingForAccess [^>]*\bcompact\b/]]) {
    assert.match(fs.readFileSync(path.join(SRC, file), 'utf8'), re, file);
  }
});
