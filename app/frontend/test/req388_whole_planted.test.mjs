import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const real = path.join(here, '..', 'src', 'lib', 'catalogList.js');
const C = 'main';
const S = 'main.sales';
const T = 'main.sales.orders';

async function load(file) { return import(`${pathToFileURL(file).href}?t=${Math.random()}`); }

test('REQ-388: real wholeCatalogsWithoutPicks drops a catalog once a child is picked and keeps others', async () => {
  const { wholeCatalogsWithoutPicks } = await load(real);
  assert.deepEqual(wholeCatalogsWithoutPicks([C], [], [T]), []);
  assert.deepEqual(wholeCatalogsWithoutPicks([C, 'other'], [S], []), ['other']);
  assert.deepEqual(wholeCatalogsWithoutPicks([C], [], []), [C]);
});

test('REQ-388: planted copy that keeps the whole catalog after a pick is caught', async () => {
  const text = fs.readFileSync(real, 'utf8');
  const planted = text.replace('return whole.filter((c) => ![...schemas, ...tables].some(under(c)));', 'return whole;');
  assert.notEqual(planted, text);
  const copy = path.join(here, '..', 'src', 'lib', `.planted_req388_${process.pid}.js`);
  fs.writeFileSync(copy, planted);
  try {
    const { wholeCatalogsWithoutPicks } = await load(copy);
    assert.notDeepEqual(wholeCatalogsWithoutPicks([C], [], [T]), [], 'the stale whole catalog is seen');
  } finally { fs.rmSync(copy, { force: true }); }
});
