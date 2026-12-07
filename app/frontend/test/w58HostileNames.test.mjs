// REQ-806 W58: hostile use case, table and business names reach the rendered docs SVG only as escaped text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { infographicFor } from '../src/lib/docgen/infographicApi.js';

const HOSTILE = '<img src=x onerror=alert(1)></text><script>alert(2)</script>"\' onload="alert(3)';

test('hostile names are escaped in the infographic SVG, and a neutral name passes unchanged', () => {
  const uc = { No: 'UC-1', Name: HOSTILE, Statement: HOSTILE, Solution: HOSTILE, 'Business Value': HOSTILE, Beneficiary: HOSTILE, Sponsor: HOSTILE,
    'Tables Involved': `c.s.${HOSTILE}`, tables: [`c.s.${HOSTILE}`], Domain: HOSTILE, 'Business Domain': HOSTILE, Subdomain: HOSTILE };
  const svg = infographicFor(uc, { orientation: 'landscape' });
  assert.ok(svg.startsWith('<svg'));
  assert.doesNotMatch(svg, /<script|<img|<[^>]*\sonerror=|<[^>]*\sonload=/i);
  assert.match(svg, /&lt;img src=x/);
  const neutral = infographicFor({ ...uc, Name: 'Orders forecast', Statement: 'Orders drop' }, { orientation: 'landscape' });
  assert.match(neutral, /Orders forecast/);
});
