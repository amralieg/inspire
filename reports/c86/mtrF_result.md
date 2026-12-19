# mtrF result (merge train F, base origin/dev 327664c63, merge tip 7353ca10d)
kreq285 MERGED (REQ-285) result-only branch: no code, fix already on dev; adds reports/c86/kreq285_result.md
kreq329 MERGED (REQ-329) result-only branch: no code, fix already on dev; adds reports/c86/kreq329_result.md
kreq336 MERGED (REQ-336) result-only branch: no code; adds reports/c86/kreq336_result.md
kreq546 MERGED (REQ-546) code: backend/implementRoutes.js, lib/permissions.js, lib/ucReads.js, server.js (reason line says "N tables"), tests permissions.test.js (+13) and rowwalkExpectedBad.test.js (+6, adds cases only, no assertion edited), walk script walkwkui546.mjs, plus q546* result files
yreqaud03 MERGED (REQ-AUD-03) result-only branch: no code; adds reports/c86/yreqaud03_result.md
No SUPERSEDED-BY (no duplicates among these five), no SKIPPED (all five results end DONE, 0 conflicts, no hunk edits an existing assertion).
Medium/Low hunks: none present.
Post-merge checks (local, merge tip 7353ca10d):
- bundle-agent-notebook.mjs from app/: empty diff (git status clean). Both notebook copies cmp-identical, 5,850,802 B each (< 6,000,000). ast.parse passes on every code cell (cells 1 and 2; cell 0 not code).
- Embed check (python3 agent/app_shell/embed.py check, from app/agent): NOT RUN to a verdict, "web/dist has no build"; with --build it fails exit 127 (npm not installed on this Arclet). The merge changes no file under app/frontend, app/agent or the notebook (only app/backend, one walk script and reports), so the embedded shell input is unchanged vs dev.
Raw pass counts (node --test, merged tree): noCompanyNames 11 pass 0 fail; permissions 18 pass 0 fail; rowwalkExpectedBad 2 pass 0 fail.
Same files on origin/dev: permissions 17 pass 0 fail; rowwalkExpectedBad 1 pass 0 fail (the +1 and +1 are the kreq546 pins).
Failures also red on dev: none.
Serverless proof: NOT submitted. The Governor CI hold (D-G13-14) forbids any serverless backend run on every profile until the REQ-1471 node fix is on dev, and it overrides the brief's backend run on my-aws. The merge touches no py test file, so the py run has an empty --files set and was not submitted either. Node proof is to be GitHub CI for scratch/c98_mtrF: no run exists yet (gh run list for the branch is empty; the coordinator opens a PR or dispatches CI).
Pushed: only scratch/c98_mtrF. Nothing created for D-33 (no App, job, alert, dashboard, Genie space).
DONE 7353ca10d
