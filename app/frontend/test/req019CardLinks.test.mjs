import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = async (entry) => {
  const out = await build({ stdin: { contents: entry, resolveDir: new URL('../src/lib/', import.meta.url).pathname, loader: 'js' }, bundle: true, write: false, format: 'esm', platform: 'node' });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
};

test('REQ-019: every built output kind has an Open link label on the card', async () => {
  const m = await bundle("export { CARD_LINK_LABELS } from './implementControl.js'; export { IMPLEMENT_OUTPUTS } from './implementWizard.js';");
  assert.ok(m.CARD_LINK_LABELS);
  for (const output of m.IMPLEMENT_OUTPUTS) assert.match(m.CARD_LINK_LABELS[output.id] || '', /^Open /, output.id);
});
