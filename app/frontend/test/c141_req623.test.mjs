import test from 'node:test';
import assert from 'node:assert/strict';
import { infographicFile } from '../src/lib/docgen/infographicFile.js';

test('REQ-623: the downloaded one-use-case infographic links its ID to the App use-case page', () => {
  const uc = { No: 'AI1-U1', Name: 'Cut cost', Domain: 'Ops' };
  const { svg } = infographicFile({ businessName: 'Acme', useCase: uc, useCases: [uc], appUrl: 'https://app.example.com', sessionId: '77' });
  assert.match(svg, /https:\/\/app\.example\.com\/#\/review\/77\/AI1-U1/);
});
