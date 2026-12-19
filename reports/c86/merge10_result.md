# merge10 (REQ-1454, REQ-1462, REQ-1472)
Base: origin/dev aa1381c5c. Branch scratch/c98_merge10, merge tip (code) 19e35eaf11a6d4babeee007efc44a1cd0dc294a8. Each merge --no-ff, reports/ stripped.

| Branch | Result | REQ ids |
|---|---|---|
| c104w04r12 | MERGED | REQ-277 285 288 290 298 |
| c104w12r5 | MERGED | REQ-599 619 654 665 762 |
| c104w30r4sr2s | MERGED | REQ-248 257 259 263 293 |
| c104w39r6 | MERGED | REQ-525 527 529 530 534 |
| c104w42sr6 | MERGED | REQ-554 561 563 564 566 |
| c104w53r1 | MERGED | REQ-0843 0844 1232 |
| c104w55r5 | MERGED | REQ-615 620 623 626 630 |
| c104w61 | MERGED | REQ-793 794 795 |
| q1469nsr9 | SKIPPED: result last line is WAITING (serverless run 164205909737269), not DONE | REQ-1469 |
| q269rb2 | MERGED; generated notebook/lib/app_shell files conflicted, took dev side then regenerated (embed write, gen_notebooks write, bundle) | REQ-269 |
| q579sr4 | MERGED | REQ-579 |
| q763r3 | MERGED | REQ-763 764 |
| q800r9 | MERGED | REQ-800 1427 1470 |
| wmvp2r6sr5rb | MERGED; app/agent/agent/app_shell/web/src/freshness.js conflict in buildLineOf (both sides added it; dev's later version kept, branch's older stricter variant dropped), generated files regenerated | REQ-214 330 331 |

No hunk editing an assertion, threshold or expected value was found (only changed existing-test line: an import line). No frontend dist conflict.

## Checks (after final merge)
- bundle-agent-notebook.mjs: empty diff. embed check and gen_notebooks check: current.
- Both notebook copies cmp-identical, 5,870,686 B (under 6,000,000); every code cell ast.parse clean (2 code cells per copy; magic lines excluded).
- merge_notebook_guard.py on q269rb2 merge: only the regenerated INSPIRE_NOTEBOOK_ASSETS pin line differs (expected).

## Tests (raw)
- req269_genie_sample_scope_test.py: 6 passed
- launchStalled.test.js: 7 pass, 0 fail
- lifecyclePlan.test.mjs: 24 pass, 0 fail
- walk091.test.mjs: 3 pass, 0 fail
- walk529.test.mjs: 5 pass, 0 fail (first run 0/1 failed on missing playwright package; passed after install)
- walk579.test.mjs: 2 pass, 0 fail
- walkmvpstart.test.mjs: 4 pass, 0 fail
- walkpick.test.mjs: 16 pass, 0 fail (first run failed on missing playwright; passed after install)
- backend noCompanyNames.test.js: 11 pass, 0 fail
Failures red on origin/dev: none (no failure remained, so no dev comparison needed).
Not run: full CI (coordinator runs on serverless); no live walk (not requested).
Created assets (D-33): none.
DONE 19e35eaf11a6d4babeee007efc44a1cd0dc294a8
