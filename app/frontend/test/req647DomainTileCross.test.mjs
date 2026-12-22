import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsx } from './tools/renderJsx.mjs';

test('REQ-647: a domain tile shows its table count and a cross to remove, plus merge and split icons', async () => {
  const m = await loadJsx('./src/components/startWizard/DomainsStep.jsx');
  const a = { name: 'Alpha', tables: ['t1', 't2'], subdomains: [] };
  const b = { name: 'Beta', tables: ['t3'], subdomains: [] };
  const html = m.renderToStaticMarkup(m.createElement(m.Domain, { domain: a, domains: [a, b], onChange() {} }));
  assert.match(html, /data-domain-count[^>]*>2 tables/);
  const remove = html.match(/<button[^>]*aria-label="Remove Alpha"[^>]*>(.*?)<\/button>/);
  assert.ok(remove, 'remove button');
  assert.match(remove[1], /lucide-x\b/);
  assert.match(html, /aria-label="Merge Alpha"/);
  assert.match(html, /aria-label="Split Alpha"/);
});
