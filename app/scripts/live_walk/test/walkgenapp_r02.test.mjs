import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, DECISIONS } from '../walkgenapp_r02.mjs';
const buttons = DECISIONS.map((n) => `<button>${n}</button>`).join('');
const good = `<div data-focus-item>Record one</div>${buttons}<script src="/assets/index-abc.js"></script>`;
dryRunSuite(test, assert, spec, good, [
  ['no record card shows', good.replace('data-focus-item', 'x')], ['Mark done is missing', good.replace('<button>Mark done</button>', '')],
  ['Snooze is missing', good.replace('<button>Snooze for later</button>', '')], ['no built asset is served', good.replace('/assets/index-abc.js', '/x.js')],
  ['an error text shows', `${good}<p>Traceback</p>`], ['the entry asset differs', good, { entry: 'assets/index-zzz.js' }],
  ['the card hides behind Genie and Screen is never switched on', `<button data-mode="screen" aria-pressed="false">Screen</button><div id="g">Genie</div>`],
]);
dryRunSuite(test, assert, spec, `<button data-mode="screen" aria-pressed="false" onclick="this.setAttribute('aria-pressed','true');document.getElementById('w').innerHTML='<div data-focus-item>One</div>${buttons}'">Screen</button><div id="w">Genie panel</div><script src="/assets/index-abc.js"></script>`, []);
