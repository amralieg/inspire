/**
 * REQ-1560: write the conclusion of a GitHub Actions run and the log tail of each failed job to a file agents can read.
 * Usage: GITHUB_TOKEN=... node scripts/ci_failure_digest.mjs <owner/repo> <run_id> <out_file>
 */
import fs from 'fs';
import { fileURLToPath } from 'url';
import redact from '../backend/lib/redact.js';

const STAMP = /^\d{4}-\d\d-\d\dT[\d:.]+Z /;
const ANSI = /\u001b\[[0-9;]*m/g;
const FAIL_TEST = /^\s*(?:✖|not ok \d+ -)\s*(.+)$/;
const ERROR_LINE = /##\[error\]|^\s*(?:\w*Error\b|Error:)|exited with|Cannot find module/;

export function parseJobLog(text, { tail = 40, max = 30 } = {}) {
  const lines = String(text || '').split('\n').map((l) => l.replace(STAMP, '').replace(ANSI, '').replace(/\r$/, ''));
  const failingTests = [];
  const errorLines = [];
  for (const line of lines) {
    const m = FAIL_TEST.exec(line);
    // The spec reporter repeats each failure in a closing list; keep one copy.
    if (m && !failingTests.includes(m[1].trim())) failingTests.push(m[1].trim());
    if (ERROR_LINE.test(line)) errorLines.push(line.trim().replace(/^##\[error\]/, ''));
  }
  const nonEmpty = lines.filter((l) => l.trim());
  return { failingTests: failingTests.slice(0, max), errorLines: errorLines.slice(0, max), tail: nonEmpty.slice(-tail) };
}

export function buildDigest(run, jobs, opts = {}) {
  const out = [`# CI digest`, `run ${run.id}: ${run.conclusion || run.status || 'unknown'} on ${run.head_sha || 'unknown sha'} ${run.html_url || ''}`.trim(), ''];
  const failed = jobs.filter((j) => j.conclusion && !['success', 'skipped', 'neutral'].includes(j.conclusion));
  if (!failed.length) out.push('no failed jobs');
  for (const job of failed) {
    out.push(`### ${job.name}: ${job.conclusion}`);
    if (job.log == null) { out.push('log unavailable'); continue; }
    const r = parseJobLog(job.log, opts);
    out.push('failing tests:', ...(r.failingTests.length ? r.failingTests.map((t) => `- ${t}`) : ['- none parsed']));
    out.push('error lines:', ...(r.errorLines.length ? r.errorLines.map((t) => `- ${t}`) : ['- none']));
    out.push('log tail:', '```', ...r.tail, '```', '');
  }
  return out.join('\n') + '\n';
}

async function gh(repo, route, token, text) {
  const resp = await fetch(`https://api.github.com/repos/${repo}${route}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!resp.ok) throw new Error(`GitHub ${route} answered ${resp.status}`);
  return text ? resp.text() : resp.json();
}

async function main() {
  redact.redactOutput();
  const [repo, runId, outFile] = process.argv.slice(2);
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !runId || !outFile || !token) { console.error('usage: GITHUB_TOKEN=... ci_failure_digest.mjs <owner/repo> <run_id> <out_file>'); process.exit(2); }
  const run = await gh(repo, `/actions/runs/${runId}`, token);
  const { jobs } = await gh(repo, `/actions/runs/${runId}/jobs?per_page=100`, token);
  // The digest job runs inside the run, so the run has no conclusion yet: take the release gate's.
  run.conclusion ||= jobs.find((j) => j.name === 'release gate')?.conclusion;
  for (const job of jobs) {
    if (job.conclusion && !['success', 'skipped', 'neutral'].includes(job.conclusion)) {
      job.log = await gh(repo, `/actions/jobs/${job.id}/logs`, token, true).catch(() => null);
    }
  }
  fs.writeFileSync(outFile, buildDigest(run, jobs));
  console.log(`wrote ${outFile}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
