const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LIB = path.join(__dirname, '..', 'lib');

function problems(I) {
  const found = [];
  const group = I.opensAppSentence('admins', 'desk');
  if (/^admins opens/.test(group)) found.push('group-is-the-subject');
  if (!/^People in admins open the App desk and read its data with their own access/.test(group)) found.push('group-sentence-wrong');
  const person = I.opensAppSentence('pat@example.com');
  if (!/^pat@example\.com opens the App and reads its data with their own access/.test(person)) found.push('person-sentence-wrong');
  return found;
}

function mutant(from, to) {
  const source = fs.readFileSync(path.join(LIB, 'inspireImplement.js'), 'utf8');
  assert.ok(source.includes(from));
  const copy = path.join(LIB, `.c140b19_req296_${process.pid}.js`);
  fs.writeFileSync(copy, source.replace(from, to));
  try { return require(copy); } finally { fs.unlinkSync(copy); delete require.cache[copy]; }
}

test('REQ-296 must-keep: a group reads "People in <group> open the App", one person reads as their own name', () => {
  assert.deepEqual(problems(require('../lib/inspireImplement')), []);
});

test('REQ-296 must-fail: a sentence that makes the group the subject, or treats every principal as a group, is caught', () => {
  const subject = problems(mutant('`People in ${p} open the App${app} and read its data', '`${p} opens the App${app} and reads its data'));
  assert.ok(subject.includes('group-is-the-subject'), subject.join(','));
  const all = problems(mutant('return /@/.test(p)', 'return false'));
  assert.ok(all.includes('person-sentence-wrong'), all.join(','));
});
