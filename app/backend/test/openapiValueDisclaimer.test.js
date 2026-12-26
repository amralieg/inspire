const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

// REQ-434: every value answer carries the full disclaimer (server.js and implementRoutes.js send `disclaimer`), so the contract names it.
const ROUTES = [['get', '/api/inspire/value'],
  ['get', '/api/inspire/value/yearly'], ['post', '/api/inspire/value/estimate']];
const missing = (doc) => ROUTES.filter(([method, p]) => {
  const schema = doc.paths?.[p]?.[method]?.responses?.['200']?.content?.['application/json']?.schema;
  return schema?.properties?.disclaimer?.type !== 'string';
}).map(([method, p]) => `${method.toUpperCase()} ${p}`);

test('every value answer documents its disclaimer string, and a schema without it is reported (must-fail)', () => {
  const doc = yaml.load(fs.readFileSync(path.join(__dirname, '..', 'openapi.yaml'), 'utf8'));
  assert.deepEqual(missing(doc), []);
  const broken = { paths: { '/api/inspire/value': { get: { responses: { 200: { content: { 'application/json': { schema: { type: 'object', properties: {} } } } } } } } } };
  assert.ok(missing(broken).includes('GET /api/inspire/value'));
});

// REQ-434 (unt42): the list above was written by hand, so a route that sends the disclaimer but is missing from it stayed undocumented.
// Derive the routes from the source: every handler that sends VALUE_DISCLAIMER.full must name `disclaimer` in the contract.
test('every route whose handler sends the disclaimer documents it in the contract (found from the source, not a list)', () => {
  const doc = yaml.load(fs.readFileSync(path.join(__dirname, '..', 'openapi.yaml'), 'utf8'));
  const found = new Set();
  for (const file of ['server.js', 'implementRoutes.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const starts = [...src.matchAll(/^\s*app\.(get|post|put)\('([^']+)'/gm)];
    starts.forEach((m, i) => {
      const body = src.slice(m.index, i + 1 < starts.length ? starts[i + 1].index : src.length);
      if (body.includes('VALUE_DISCLAIMER.full')) found.add(`${m[1]} ${m[2]}`);
    });
  }
  assert.ok(found.size >= 6, `found ${[...found].join(', ')}`);
  const undocumented = [...found].filter((key) => {
    const [method, p] = key.split(' ');
    return doc.paths?.[p]?.[method]?.responses?.['200']?.content?.['application/json']?.schema?.properties?.disclaimer?.type !== 'string';
  });
  assert.deepEqual(undocumented, []);
});
