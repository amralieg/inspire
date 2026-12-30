// Row proofs: import a copy of a src/lib module with one planted mutation, so a test shows its own check failing on the broken code.
// The copy sits in its own temp dir with relative imports pointed back at src/lib, and is removed at once. Returns the module namespace.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importCopy } from '../support/mutatedCopy.cjs';

const lib = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'lib');

export async function loadMutated(file, from, to) {
  const src = fs.readFileSync(path.join(lib, file), 'utf8');
  const out = from === undefined ? src : src.replace(from, to);
  if (from !== undefined) assert.notEqual(out, src, `the planted mutation must change ${file}`);
  return importCopy(path.join(lib, file), out, file.replace(/\.js$/, '.mjs'));
}
