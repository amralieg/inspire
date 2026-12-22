// Row proofs: import a copy of a src/lib module with one planted mutation, so a test shows its own check failing on the broken code.
// The copy sits beside the original (its relative imports resolve) and is removed at once. Returns the module namespace.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const lib = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'lib');

export async function loadMutated(file, from, to) {
  const src = fs.readFileSync(path.join(lib, file), 'utf8');
  const out = from === undefined ? src : src.replace(from, to);
  if (from !== undefined) assert.notEqual(out, src, `the planted mutation must change ${file}`);
  const copy = path.join(lib, `.mutated${process.pid}${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(copy, out);
  try { return await import(pathToFileURL(copy).href); } finally { fs.rmSync(copy, { force: true }); }
}
