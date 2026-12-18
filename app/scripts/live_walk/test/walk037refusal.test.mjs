import test from 'node:test';
import { dryRunSuite } from './dryRun.mjs'; import assert from 'node:assert/strict'; import { spec } from '../walk037refusal.mjs';
const dlg = (inner) => `<div role="dialog">${inner}</div>`;
const good = dlg('<p data-source-refused>The App cannot read its sources yet, so the build cannot start. Grant access first, then build.</p><button>Let go/inspire read these tables</button><button>Check again</button>');
dryRunSuite(test, assert, spec, good, [
  ['the refusal sentence is missing', dlg('<button>Let go/inspire read these tables</button>')],
  ['the grant action is missing', dlg('<p data-source-refused>The App cannot read its sources yet, so the build cannot start. Grant access first, then build.</p>')],
  ['the refusal sentence and action are only in a stacked Permission Required dialog, not in the wizard', dlg('<h2>Permission Required</h2><p data-source-refused>The App cannot read its sources yet, so the build cannot start.</p><button>Let go/inspire read these tables</button>') + dlg('<p>Step 4 of 4</p>')],
  ['an enabled build button is offered', good.replace('</div>', '<button>All Good, Build it Now</button></div>')],
], { session: '1' });
test('cleared phase: refusal gone and build offered passes; refusal still shown fails', async () => {
  const { expectOn } = await import('./dryRun.mjs');
  assert.deepEqual(await expectOn(spec, dlg('<button>All Good, Build it Now</button>'), { session: '1', phase: 'cleared' }), []);
  assert.ok((await expectOn(spec, good, { session: '1', phase: 'cleared' })).length > 0);
});
