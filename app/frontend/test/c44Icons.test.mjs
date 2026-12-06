// REQ-626 (W11): every domain, use case kind and kind family the App knows resolves to a real icon, not the generic sparkle fallback,
// and every icon name the table can return exists in both the App (lucide) map and the export (SVG) map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../../agent/agent/app_shell/web/src/kinds.js';
import { WORDS, iconFor } from '../src/lib/iconWords.js';
import { ICON_COMPONENTS } from '../src/lib/iconComponents.js';
import { ICONS } from '../src/lib/docgen/designs/infog/icons.js';

const FB = '__fallback__';
const DOMAINS = ('Customer Finance Operations Marketing Sales Risk Compliance HR Workforce Product Supply Logistics Manufacturing Quality Safety Fraud '
  + 'Security Legal Procurement Pricing Inventory Claims Underwriting Patient Clinical Pharmacy Energy Network Fleet Maintenance Asset Merchandising Store '
  + 'Service Support Digital Web Strategy Treasury Revenue Cost Billing Payments Lending Credit Insurance Governance Sustainability Environment Research '
  + 'Engineering IT Data Content Partner Vendor Channel Experience Loyalty Retention Churn Talent Facilities Transportation Aviation Telecom Media Agriculture Education').split(' ');

test('every use case kind and family label has a non-fallback icon', () => {
  const labels = [...KINDS.kinds, ...KINDS.families].map((x) => x.label);
  assert.ok(labels.length > 50);
  const missing = labels.filter((l) => iconFor(l, FB) === FB);
  assert.deepEqual(missing, []);
});

test('every common domain name has a non-fallback icon', () => {
  assert.deepEqual(DOMAINS.filter((d) => iconFor(d, FB) === FB), []);
});

test('every icon name in the table exists in the App map and the export map', () => {
  for (const [, name] of WORDS) {
    assert.ok(ICON_COMPONENTS[name], `App map lacks ${name}`);
    assert.ok(ICONS[name], `export map lacks ${name}`);
  }
});

test('must-keep: unknown text still falls back, earlier matches unchanged', () => {
  assert.equal(iconFor('zzz qqq', FB), FB);
  assert.equal(iconFor('Forecast'), 'trendUp');
  assert.equal(iconFor('Customer'), 'users');
});
