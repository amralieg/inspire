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

// Browser variant: the dev server's answer for one source module is rewritten in the page (nothing is written to src). Call from openUi's
// `init`, before the page loads. `from` must occur in the served (transformed) module, else the test fails: a mutant that did not take is no proof.
export async function plantInServed(page, urlPart, from, to) {
  const planted = { n: 0 };
  await page.route(`**/${urlPart}*`, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (!body.includes(from)) return route.fulfill({ response, body });
    planted.n += 1;
    return route.fulfill({ response, body: body.split(from).join(to) });
  });
  return planted;
}
