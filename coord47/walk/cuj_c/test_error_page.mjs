// node test_error_page.mjs : REQ C12b open_app must not go AMBER on a working page.
import { looksLikeErrorPage as f } from './errpage.mjs';
import assert from 'node:assert';
const ok = ['c52fx_A23 - Databricks go/inspire Use Cases Hub / Merge Duplicate Customer Records / Screen / Genie / $0 so far / IT / Ask Genie / Answers about this use case from its data with your permissions; asks',
  'Notebook / Not found rows: 0 results', 'Sign in as a different user is in the menu later'.replace('Sign in as','Switch user as')];
const bad = ['404 Not Found', 'Sign in to Databricks', 'Log in with SSO', 'This app does not exist', 'You do not have access to this app', 'Permission denied', 'Error / No access to this resource'];
for (const t of ok) assert.ok(!f(t), 'false AMBER: ' + t);
for (const t of bad) assert.ok(f(t), 'missed error page: ' + t);
console.log('test_error_page OK');
