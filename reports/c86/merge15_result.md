# merge15 result

| branch | MERGED/SKIPPED (reason) | REQ ids |
|---|---|---|
| q528r3 | MERGED | REQ-528 |
| q545r2sr2 | SKIPPED (code already on origin/dev (merge changes only reports)) | REQ-545 |
| q550r5 | SKIPPED (code already on origin/dev (only reports differ)) | REQ-550 |
| q553fr1 | SKIPPED (code already on origin/dev (only reports differ)) | REQ-553 |
| q553r3 | SKIPPED (ancestor of q553fr1, which is itself already on dev) | REQ-553 |
| q567r1sr5 | SKIPPED (code already on origin/dev (only reports differ)) | REQ-567 |
| q571sr4 | SKIPPED (code already on origin/dev (only reports differ)) | REQ-571 |
| q572sr3sr3 | MERGED | REQ-572 |
| q574r4 | MERGED | REQ-574 |
| q578r4 | SKIPPED (code already on origin/dev (only reports differ)) | REQ-578 REQ-579 |
| q594hr3 | MERGED | REQ-594h |
| q599nr3 | MERGED | REQ-599 |
| q639r3 | MERGED | REQ-639 |
| q643n | MERGED | REQ-643 |
| q643r4 | SKIPPED (code already on origin/dev (only reports differ; q643n merged first)) | REQ-643 |
| q757c27 | MERGED | REQ-757-c27 |
| q768m | SKIPPED (code already on origin/dev (only reports differ)) | REQ-768 |
| q785nr3 | MERGED | REQ-785 |
| q879fr7 | MERGED | REQ-0879 REQ-418 |
| qaud16 | MERGED | REQ-AUD-16 |
| qupg01r9 | MERGED | REQ-UPG-01 |
| w037r8 | MERGED | REQ-037 |
| w092m | MERGED (generated-file conflicts took dev side; regeneration left no diff) | REQ-092 REQ-506 |
| w1457r3 | SKIPPED (real conflict in app/scripts/live_walk/walk1457.mjs (add/add): dev carries a newer superset of this walker, branch adds nothing else) | REQ-1457 |
| w329r3sr5 | MERGED (mvp.mjs conflict: both intents kept (--no-app and --grouping)) | REQ-329 |
| w449r2 | MERGED | REQ-449 REQ-472 |
| wkaccr2 | MERGED (walk420.mjs add/add: dev kept, branch walker saved as walk420catalogs.mjs) | REQ-178 REQ-420 REQ-422 REQ-456 REQ-593a |
| wkc3br11 | MERGED | REQ-1454 REQ-1458 REQ-285 REQ-288 |
| wkmvp2m | SKIPPED (code already on origin/dev (only reports differ)) | REQ-214 |
| wkuir4 | MERGED | REQ-546 REQ-618 REQ-823 REQ-824 |
| wkx1r1 | MERGED | REQ-039 REQ-048 REQ-198 REQ-294 REQ-312 REQ-335 |
| wkx2r10 | MERGED | REQ-077 REQ-101 REQ-103 REQ-118 REQ-119 |
| wkx3r10 | MERGED (mvp.mjs + walkmvpstart.test.mjs conflicts: both intents kept; dlg locator took the branch ":visible" form (its test asserts it), dev hasText filter dropped, no test asserts it. No existing assertion edited) | REQ-0850 REQ-124 REQ-133 REQ-152 REQ-210 REQ-213 REQ-225 |
| wkx6r9 | MERGED | REQ-522 REQ-531 REQ-549 REQ-595b REQ-604 REQ-617 REQ-642 REQ-643 |

All 34 candidates ended in DONE. 23 merged, 11 skipped.

## Checks
- bundle-agent-notebook.mjs: empty diff; embed.py write then check: current; both notebook copies cmp-identical, 5,870,686 B (under 6,000,000); every code cell of the 3 agent notebooks ast.parse clean; inspire_lib.py parses. No frontend src changed, so no frontend build.
- Tests (raw counts):
  - backend noCompanyNames + repoLedger: 14 tests, 14 pass, 0 fail
  - live_walk mvpChecks + walk594h + walk599: 16 tests, 15 pass, 1 fail (walk594h.test.mjs: Cannot find module 'playwright', imported via walklib.mjs; environment lacks playwright; the file is new on this branch so it has no dev run to compare, the same import fails for any walklib test here)
  - live_walk walk643 + walk879 + walkwkui: 19 tests, 19 pass
  - live_walk walkmvpstart: 7 tests, 7 pass
  - pytest test_submit_walk.py + v263_usage_report_tags_test.py: 139 passed
- Not run: full CI suites (coordinator runs them on serverless); no live walks (merge task, no App created, nothing to delete under D-33).
DONE 32725cdd4
