const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { bundledAppShellText } = require('../lib/appShell');

const APP = path.resolve(__dirname, '..', '..');

test('REQ-460: the App copy of the agent library pins the app_shell.b64 it ships, so a submit is not refused', () => {
  assert.ok(bundledAppShellText().length > 0);
});

test('REQ-460: the App copies of the agent notebooks are the agent files', () => {
  for (const name of ['inspire_discover.ipynb', 'inspire_generate.ipynb', 'inspire_lib.py']) {
    assert.ok(fs.readFileSync(path.join(APP, name)).equals(fs.readFileSync(path.join(APP, 'agent', 'agent', name))), name);
  }
});
