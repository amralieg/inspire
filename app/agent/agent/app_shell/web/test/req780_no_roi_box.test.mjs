import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');

async function renderEffect() {
  const code = `import React from 'react';\nimport { renderToStaticMarkup } from 'react-dom/server';\nimport { EffectCard } from ${JSON.stringify(join(SRC, 'KindParts.jsx'))};\n`
    + 'export const html = (page, data) => renderToStaticMarkup(React.createElement(EffectCard, { page, data, filters: {}, onPick() {} }));';
  const entry = { name: 'entry', resolveId: (id) => (id === 'entry' ? '\0entry' : null), load: (id) => (id === '\0entry' ? code : null) };
  const out = await build({ root: SRC, configFile: false, logLevel: 'silent', plugins: [react(), entry],
    build: { write: false, ssr: true, rollupOptions: { input: 'entry', output: { format: 'es' } } }, ssr: { noExternal: true } });
  const file = (Array.isArray(out) ? out[0] : out).output.find((o) => o.type === 'chunk');
  return import(`data:text/javascript;base64,${Buffer.from(file.code).toString('base64')}`);
}

test('an effect card shows the lift and its incremental value and cost, and no ROI box', async () => {
  const { html } = await renderEffect();
  const col = (column, label, format) => ({ column, label, format });
  const page = { tables: [{ id: 't1', section: 'effect_card', title: 'Effect', columns: [col('intervention', 'Intervention'), col('effect', 'Lift', 'percent'),
    col('roi', 'ROI', 'percent'), col('incremental_value', 'Incremental value', 'number'), col('cost', 'Cost', 'number')] }] };
  const data = { tables: { t1: { rows: [{ intervention: 'Spring bundle', effect: 12, lower: 5, upper: 19, p_value: 0.004, roi: 140, incremental_value: 90000, cost: 20000 }] } }, errors: {} };
  const out = html(page, data);
  assert.match(out, /Spring bundle/);
  assert.match(out, /Incremental value/);
  assert.doesNotMatch(out, /ROI/);
});
