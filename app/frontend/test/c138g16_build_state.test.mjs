// c138g16: node-level pins for Build page and version state rows. Source reads only (no browser, no installs).
// Each pin has a must-keep case (the real source) and a must-fail case (the same source with the behaviour removed).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(new URL(`../src/${rel}`, import.meta.url), 'utf8');
const settingsJsx = read('components/UseCaseSettings.jsx');
const progressJsx = read('components/MvpProgress.jsx');

// REQ-232: Save on the Settings panel shows a busy state while it works and the failure text when it is refused.
const savesBusyAndReportsFailure = (src) => {
  const save = src.slice(src.indexOf('const save = async'), src.indexOf('const run = async'));
  return /setBusy\('save'\)/.test(save)
    && /catch \(e\) \{\s*setMessage\(e\.message\)/.test(save)
    && /finally \{\s*setBusy\(''\)/.test(save)
    && /<SaveButton busy=\{busy === 'save'\} disabled=\{busy !== ''\}/.test(src);
};

test('REQ-232: Settings Save shows busy while saving and shows the refusal text, then frees the button', () => {
  assert.ok(savesBusyAndReportsFailure(settingsJsx), 'must keep: busy state, error message, release in finally');
  const noBusy = settingsJsx.replace("<SaveButton busy={busy === 'save'}", '<SaveButton busy={false}');
  assert.ok(!savesBusyAndReportsFailure(noBusy), 'must fail: a Save with no busy state is caught');
  const swallowed = settingsJsx.replace('setMessage(e.message);\n    } finally {\n      setBusy(\'\');\n    }\n  };\n  const run', 'void e;\n    } finally {\n      setBusy(\'\');\n    }\n  };\n  const run');
  assert.notEqual(swallowed, settingsJsx, 'the mutation applied');
  assert.ok(!savesBusyAndReportsFailure(swallowed), 'must fail: a swallowed 403 is caught');
});

// REQ-607: the Build progress card links to the Databricks job that builds the App, in a new tab.
const followsJob = (src) => /\{runUrl && \(\s*<a data-build-job-link="" [^>]*href=\{runUrl\} target="_blank" rel="noreferrer">\s*Follow the job in Databricks/.test(src);

test('REQ-607: the Build progress card has a Follow the job in Databricks link that opens the run in a new tab', () => {
  assert.ok(followsJob(progressJsx), 'must keep: link bound to runUrl, new tab, noreferrer');
  assert.ok(!followsJob(progressJsx.replace('href={runUrl} target="_blank"', 'href="#" target="_blank"')), 'must fail: a link that does not go to the run is caught');
  assert.ok(!followsJob(progressJsx.replace('{runUrl && (', '{false && (')), 'must fail: a link that never shows is caught');
});
