f516keep MERGED 3c657dd9a (tip b4f44ef35 adds only a result file) tests req516ReviewRows.ui 13/13, c32ResBoxes 4/4 (decided test unchanged)
m0860 SKIP no code diff vs dev; fix already on dev 76506ba35 and 1199d5755 (both ancestors of origin/dev). Branch tip bb468cc0b (brief named c99e557be, not in the mirror)
m180 MERGED 70cc39aca (tip 30885611e adds only a result file) tests implementPickedTableMissing 8/8
m211 SKIP no code diff vs dev; fix already on dev e80ada8d6 (ancestor of origin/dev), test rc2_fix_read_access_card_test.py
m220r2 MERGED 9d7da5d08 (adds walk script walk220.mjs only; the fix itself is on dev e80ada8d6; walk PASS reported by the branch)
m255 SKIP no code diff vs dev; fix already on dev c8d04aa54 and 831c53802 (ancestors of origin/dev). Branch tip ace48aab6 (brief named dd755eec2, not in the mirror)
CHECK reports untracked (git rm --cached); only this file stays
CHECK frontend dist deleted and rebuilt (npm ci, npm run build): no diff against the merged dist
CHECK bundle-agent-notebook leaves no diff; both notebook copies cmp-identical, 5849377 B each (under 6000000); 4 code cells ast.parse, 0 failures
CHECK noCompanyNames.test.js 11/11
CHECK python serverless run 241236154560327 on my-aws, suite py, sha 3a37989c5dd9e49c249485aa5dde57208bc02371, file rc2_fix_read_access_card_test.py (no merged fix changed python; this is the skipped m211 test)
CHECK node suites on serverless: not submitted (CI hold D-G13-14); GitHub CI run for the pushed branch not yet cited
CHECK python serverless run 241236154560327 on my-aws: TERMINATED:SUCCESS, rc2_fix_read_access_card_test.py 5 passed in 7.14s (task run 474987691279036)
CHECK mtrUr1 re-check on branch: noCompanyNames.test.js 11/11, notebook copies cmp-identical, bundle-agent-notebook leaves no diff
CHECK node suites: no serverless run submitted (CI hold D-G13-14); no GitHub CI run cited, the pushed branch has no CI run yet
CREATED none (no App, job, alert, dashboard or Genie space created; D-33 n/a)
DONE 3a37989c5dd9e49c249485aa5dde57208bc02371
