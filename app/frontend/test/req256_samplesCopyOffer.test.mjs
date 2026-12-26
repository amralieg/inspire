import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { samplesCopyOffers } from '../src/lib/implementWizard.js';

test('256 a samples source gets a non-blocking copy offer on any step, others none', () => {
  for (const step of ['how', 'data', 'delivery']) {
    assert.deepEqual(samplesCopyOffers(['samples.nyc.trips', 'main.s.t'], step), [{ step, offer: 'Copy samples.nyc.trips into your catalog', blocks: false }]);
  }
  assert.deepEqual(samplesCopyOffers(['main.s.t'], 'how'), []);
  assert.deepEqual(samplesCopyOffers(undefined, 'how'), []);
});

const root = new URL('../', import.meta.url).pathname;

async function html(props) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'req256-'));
  const outfile = path.join(dir, 'm.cjs');
  try {
    await build({
      stdin: { contents: "import { createElement } from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import M from './src/components/SamplesCopyMessage.jsx';\nexport const out = (p) => renderToStaticMarkup(createElement(M, p));", resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
      bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic',
    });
    return createRequire(import.meta.url)(outfile).out(props);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('256 the rendered message offers the copy for a samples source and shows one message only', async () => {
  const offer = await html({ tables: ['samples.nyc.trips'], step: 'data', copies: undefined });
  assert.match(offer, /data-samples-copy-offer/);
  assert.match(offer, /Copy samples\.nyc\.trips into your catalog/);
  const both = await html({ tables: ['samples.nyc.trips'], step: 'data', copies: { tables: ['samples.nyc.trips'], schema: 'main.s' } });
  assert.match(both, /data-samples-copy-notice/);
  assert.doesNotMatch(both, /data-samples-copy-offer/);
  assert.equal(await html({ tables: ['main.s.t'], step: 'data', copies: undefined }), '');
});

test('256 the wizard page mounts the message with its source tables, step and preflight copies', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /<SamplesCopyMessage tables=\{sourceTables\} step=\{step\} copies=\{preflight\?\.sample_copies\} \/>/);
});
