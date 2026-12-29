import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const reaskLogProblem = (log) => {
  const text = String(log || '');
  const bad = text.split('\n').filter((l) => /\[DATA-FILTER-LABEL\].*is not a JSON list/.test(l));
  if (bad.length) return `the name re-ask answer was refused as "not a JSON list" ${bad.length} time(s): ${bad[0].slice(0, 200)}`;
  if (!/\[NAME-LENGTH\]/.test(text)) return 'the run log has no [NAME-LENGTH] line, so the name re-ask is unproven';
  return '';
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problem = reaskLogProblem(readFileSync(process.argv[2], 'utf8'));
  if (problem) { console.error(`REQ-337 ${problem}`); process.exit(1); }
  console.log('REQ-337 OK: no "not a JSON list" warning in the run log');
}
