const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const APP = path.join(__dirname, '..', '..');
const read = (...p) => fs.readFileSync(path.join(APP, ...p), 'utf8');

test('REQ-350 journey: every offline-checkable step of install, Discover, build an App, publish, open, Uninstall all has its entry point', async () => {
  assert.match(read('installer', 'inspire_setup.py'), /^def run\(env\)/m, 'install: the installer entry point');
  assert.match(read('frontend', 'src', 'pages', 'ChoosePage.jsx'), /data-start-new/, 'Discover: the Start new discovery control');
  assert.ok(fs.existsSync(path.join(APP, 'frontend', 'src', 'components', 'startWizard', 'StartWizard.jsx')), 'Discover: the wizard');
  const routes = read('backend', 'implementRoutes.js');
  for (const route of ['plan', 'submit', 'uninstall-plan', 'uninstall-one']) {
    assert.match(routes, new RegExp(`app\\.post\\('/api/inspire/implement/${route}'`), `build and uninstall: POST ${route} is served`);
  }
  const control = read('frontend', 'src', 'lib', 'implementControl.js');
  assert.match(control, /app: 'app_url'/, 'open: the card reads the App url');
  assert.match(control, /app: 'Open App'/, 'open: the card link is labelled Open App');
  assert.match(control, /Published/, 'publish: the card states the publish state');
  assert.match(read('frontend', 'src', 'pages', 'ResultsPage.jsx'), /UninstallManyDialog/, 'Uninstall all: the page mounts the dialog');
  const dialog = read('frontend', 'src', 'components', 'UninstallManyDialog.jsx');
  for (const route of ['uninstall-plan', 'uninstall-one']) assert.match(dialog, new RegExp(`implement/${route}`), `Uninstall all: the dialog calls ${route}`);
  const modes = await import(path.join(APP, 'agent', 'agent', 'app_shell', 'web', 'src', 'modes.js'));
  assert.equal(modes.AGENT_PAGE_SHOWN, false);
  assert.equal(modes.shownSections(['dashboard', 'work', 'agent', 'settings']).includes('agent'), false, 'the generated App nav has no Agent link');
});
