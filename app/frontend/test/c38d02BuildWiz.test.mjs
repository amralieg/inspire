import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('RC7W-W6b-02: a value still loading never reads "No value yet"', () => {
  const panel = src('components/MvpValuePanel.jsx');
  // The answers read has not come back (calculated.loaded false) and no total names the status: the box says it is loading, and "none" stays false.
  assert.match(panel, /const loading = !saved && !calculated\.loaded && !summary;/);
  assert.match(panel, /const none = !loading && !saved && /);
  assert.match(panel, /data-value-loading=""[^>]*>Loading value/);
});

test('RC7W-W6b-03: right after Build is clicked "Starting your build" is on screen', () => {
  const wiz = src('pages/ImplementWizard.jsx');
  const submit = wiz.slice(wiz.indexOf('const submit = async'), wiz.indexOf('const generateNotebook'));
  assert.match(submit, /beginStartingBuild\(sent\.use_case_id\)/);
  // The queued placeholder mounts the Build page's progress, which ends the cover (MvpProgress.jsx:171): the wizard does not draw it at the click.
  assert.doesNotMatch(submit, /label: 'The build' \}\)\]\), onQueued\)/);
});
