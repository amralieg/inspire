# fix574b: REQ-574 red tasks on CI run 163181510977380 (my-adp)

Branch scratch/c77_fix574b = scratch/c75_fix574 (cd2811564) + merge of origin/dev (18 commits behind).
No source change was needed: no red is caused by the branch.

| Red task | Failing tests (both attempts unless noted) | Caused by branch? | Evidence |
|---|---|---|---|
| frontend_15of64 | D27 Build list shows calculated value; Choose run row More items at 1024x768; REQ-636/646 catalog grouping; 6-table schema no warning | No | Build/Launch/Classify UI tests; none import ResultsOverview, artifactFiles or useCaseFiles. Branch was 18 commits behind dev; dev since merged the VALUE-NODATA and totals-403 fixes in the D27 area. This shard passed in the dev baseline (different shard layout). |
| frontend_19of64 | C47-CUJ-C-F09 Check again on source refusal | No (flaky) | Same test failed in dev baseline 696155466810684 attempt 0 and passed on retry. |
| frontend_47of64 | Landing slides trackpad strokes (120 s timeout); first attempt also B-11, REQ-581 U2, W1 | No | Same Landing trackpad timeout failed in baseline on both attempts. |
| frontend_57of64 | "#/build with a slow reply shows Loading your builds" (~21 s) | No | Same test failed in baseline on both attempts. |
| python_14of16 | req415_swallowed_name_error_test startup probe, pytest-timeout 600 s | No | Same timeout failed in baseline attempt 0 (retry green). Pure timeout, unrelated to the diff. |
| shell_7of12 | malformed link opens defaults; old links under every layout | No (flaky) | Same two tests failed in baseline attempt 0 (130 s timeouts), green on retry. Branch attempt 1 failed only the malformed-link one by timeout (120 s). |
| shell_12of12 | every page kind fits 1280x800 (128-132 s) | No (flaky) | Failed in baseline attempt 0, green on retry; branch hit it twice, a 130 s browser timeout. |
| frontend_15of64 / D37 (attempt 1 only) | D37 after a 401 the Build page stops polling | No | Build page; dev since merged the C75-VALUETOTALS-403 session-check fix. |

Branch-relevant tests (upg05OtherFiles, c32Doc1Infog, noCompanyNames) pass locally; the agent notebook cmp and bundle leave no diff.
No failing test touches the Documents panel. The reds are 120-130 s browser timeouts that also occur on the dev baseline, plus drift fixed on dev.
Files changed by this task: this report only, plus the origin/dev merge. useCaseFiles contract unchanged.
Not done: no serverless rerun (coordinator runs CI).
