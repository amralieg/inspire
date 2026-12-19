REQ-247 PASS py run 59587346526153 my-adp, 35 passed 0 failed (rc2_fix_join_scope, p73_placeholder_default, p63_unpublished_status) on dev 11d51e68a
REQ-269 PASS py run 69826477528605 my-adp, 6 passed 0 failed (req269_genie_sample_scope) on dev 11d51e68a
Created assets (D-33): none (no App, job, schema or folder created beyond CI submit runs)
REQ-253 PASS py run 852679491407152 my-gcp (resubmit of failed 291307227100102), 1370 passed 157 skipped 0 failed, params *v142*,*v161*,*v168*,*v169*,*v145*
REQ-285 NOT-PROVABLE bulk-done part PASS py run 431546767556674 my-adp 6 passed 0 failed; shell part repeat infra error run 85024034317567 my-gcp: FileNotFoundError: [Errno 2] No such file or directory: 'npm' (REQ-1471, not retried); screen row, walk at final build
REQ-248 PENDING backend run 812168204935650 my-gcp TIMEDOUT after 3063s with no output/counts (infra, 'Run timed out'); first run 8120516690000 Exec format error node (REQ-1471). Serverless node suites on hold (D-G13-14): proving on GitHub CI for this branch, screen row, walk at final build
Created assets (D-33): none (no App, job, schema or folder created; GitHub CI dispatch only)
REQ-248 PENDING GitHub CI run 50442757075 (sha 2be1ba2b3) still queued at 04:32Z (created 04:21Z, no job started; runner queue backed up across ~8 branches), no counts yet; screen row, walk at final build. Not rerun (serverless node suites on hold D-G13-14). Created assets (D-33): none
REQ-248 PENDING GitHub CI run 50442757075 (sha 2be1ba2b3) still entirely queued at 04:44Z (all 27 jobs incl. backend node suite status queued, none started); no counts yet. Not rerun, no serverless node suite submitted (D-G13-14). Screen row, walk at final build. Created assets (D-33): none
WAITING gh-50442757075 github-ci read the backend node suite job of GitHub CI run 50442757075 (amralieg/inspire, branch scratch/c98_devp06r2): PASS REQ-248 TESTS-PASS if 0 failed and tests ran, else FAIL/NOT-PROVABLE with the error line; then write DONE <sha>
