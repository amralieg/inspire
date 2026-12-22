import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const SRC = new URL('../../agent/agent/app_shell/web/src/KindParts.jsx', import.meta.url).pathname;

async function render(props) {
  const r = await build({
    stdin: { contents: `import { EffectCard } from ${JSON.stringify(SRC)}; import { renderToString } from 'react-dom/server'; import React from 'react'; module.exports = (p) => renderToString(React.createElement(EffectCard, p));`, resolveDir: process.cwd() },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.js': 'jsx', '.css': 'empty', '.svg': 'empty' }, nodePaths: [`${process.cwd()}/node_modules`], external: ['echarts', 'echarts/*'], logLevel: 'silent',
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, createRequire(import.meta.url));
  return m.exports(props);
}

test('REQ-780: an effect card shows the lift and cost, never an ROI box', async () => {
  const page = { tables: [{ id: 't1', section: 'effect_card', title: 'Effect', columns: [{ column: 'intervention' }, { column: 'effect', label: 'Lift', format: 'percent' }, { column: 'roi', label: 'ROI', format: 'percent' }, { column: 'cost', label: 'Cost', format: 'number' }] }] };
  const data = { tables: { t1: { rows: [{ intervention: 'Spring bundle', effect: 12, lower: 5, upper: 19, p_value: 0.004, roi: 140, cost: 20000 }] } } };
  const html = await render({ page, data, filters: {}, onPick() {} });
  assert.match(html, /Spring bundle/);
  assert.match(html, /Cost/);
  assert.doesNotMatch(html, /ROI/);
});
