Reproduction on origin/dev 503414f90 (after installing backend and frontend deps): inspireSetup 1 fail (grant probe saw 1 extra statement), happyPathStops 1 fail (1 !== 2), implementTableReads 1 fail (403 body gained permissions and request), c92MissingTable500 (b) 1 fail (200 !== 403). Without frontend deps the files fail to load, so CI needs them installed.
inspireSetup: executed-statement lists for catalog sales and inspire_lakebase gain the one read-only SELECT of write privileges -> REQ-1468 8de38ad72
happyPathStops: checkCallRefused throw sites 2 -> 1 -> REQ-037 d21cbbed3
implementTableReads: 403 body {error, unreadable} -> {error, unreadable, permissions: [], request: 'inspire'} -> 97aa25b09 (carries grants), 12933dc4f (request)
c92MissingTable500 (b): unknown session with no session table, 403 -> 200 (2 assertions: OTHER and PERSON on session 2002; the 1001-not-yours 403 stays) -> REQ-1410 07445c892, 404e8f3f6
After: the 4 files pass (16, 6, 17, 7 tests), noCompanyNames passes (11), notebook cmp and bundle leave no diff.
Full backend suite (node --test backend/test/*.test.js): 4771 tests, 4760 pass, 8 fail, 3 skipped. The 8 failures are in tests outside these four and untouched (JSON.parse allowlist, root-tree entries, golden check mode x2, Python installer tests, table-read refusal tests x2 with the same permissions/request body shape, repo-root entries). Not worked on here per the brief.
DONE 9f8dee1b4
