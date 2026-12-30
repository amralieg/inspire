// REQ-607: the MVP build page shows a button that opens the Databricks job that builds the MVP, so the user can follow it and trace the logs there.
// Static markup of the real MvpProgress component (no browser). must-keep: link bound to the run URL, new tab, noreferrer; absent without a run.
// must-fail: planted mutations of the component (link to "#", link never shown, same-tab link) are caught by the same check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const src = path.join(root, 'src/components/MvpProgress.jsx');
const RUN = 'https://example.invalid/jobs/1/runs/2';

async function load(mutate = (s) => s) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r607-'));
  const outfile = path.join(dir, 'b.cjs');
  const plugin = { name: 'mutate', setup(b) { b.onLoad({ filter: /MvpProgress\.jsx$/ }, (a) => (path.resolve(a.path) === src ? { contents: mutate(readFileSync(src, 'utf8')), loader: 'jsx', resolveDir: path.dirname(src) } : null)); } };
  await build({
    stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as MvpProgress } from './src/components/MvpProgress.jsx';",
      resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [plugin],
  });
  const m = createRequire(import.meta.url)(outfile);
  rmSync(dir, { recursive: true, force: true });
  return (runUrl) => m.renderToStaticMarkup(m.createElement(m.MvpProgress, {
    stages: [], summary: { active: true, headline: 'Building', span: '2 min' }, chip: { label: 'Building', tone: 'info' }, toneClass: () => '',
    view: { open: false, show() {}, close() {} }, runUrl,
  }));
}

function checkFollowJob(render) {
  const out = render(RUN);
  const a = /<a [^>]*data-build-job-link[^>]*>[^<]*Follow the job in Databricks/.exec(out);
  assert.ok(a, 'Follow the job in Databricks link is shown when a run exists');
  assert.match(a[0], new RegExp(`href="${RUN}"`));
  assert.match(a[0], /target="_blank"/);
  assert.match(a[0], /rel="noreferrer"/);
  assert.doesNotMatch(render(''), /data-build-job-link/, 'no link without a run');
}

test('REQ-607: the build progress card links to the Databricks job in a new tab, and only when a run exists', async () => {
  checkFollowJob(await load());
});

test('REQ-607 must-fail: planted mutations of the real component are caught', async () => {
  for (const [name, mut] of [
    ['link goes nowhere', (s) => s.replace('href={runUrl} target="_blank"', 'href="#" target="_blank"')],
    ['link never shown', (s) => s.replace('{runUrl && (', '{false && (')],
    ['same tab', (s) => s.replace('target="_blank" rel="noreferrer">\n                Follow', 'rel="noreferrer">\n                Follow')],
    ['link always shown', (s) => s.replace('{runUrl && (', '{true && (')],
  ]) {
    const mutated = await load(mut);
    assert.throws(() => checkFollowJob(mutated), undefined, name);
  }
});
