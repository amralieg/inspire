import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk082.mjs';
const card = (primary, extra = '') => `<section><button data-app-reads-primary="${primary}">x</button><button data-app-reads-choice="check">Check again</button>${extra}</section><p>${primary === 'grant' ? 'The App can read its data now.' : 'The grant SQL is copied. Send it to the owner.'}</p>`;
dryRunSuite(test, assert, spec, card('copy', '<button data-app-reads-choice="copy">See the grant</button>'), [
  ['two primary actions', card('copy') + '<button data-app-reads-primary="grant">y</button>'],
  ['the primary is the wrong one', card('grant'), { primary: 'copy' }],
  ['no Check again', '<button data-app-reads-primary="copy">x</button><p>The grant SQL is copied.</p>'],
  ['no outcome after the click', '<button data-app-reads-primary="copy">x</button><button data-app-reads-choice="check">Check again</button>'],
  ['a grant that failed is shown instead of an outcome', '<button data-app-reads-primary="grant">x</button><button data-app-reads-choice="check">Check again</button><p data-app-reads-result="grant">Some grants could not be applied: failed</p>', { primary: 'grant' }],
], { session: 's', primary: 'copy' });
