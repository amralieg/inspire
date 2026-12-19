REQ-247 PASS py run 59587346526153 my-adp, 35 passed 0 failed (rc2_fix_join_scope, p73_placeholder_default, p63_unpublished_status) on dev 11d51e68a
REQ-269 PASS py run 69826477528605 my-adp, 6 passed 0 failed (req269_genie_sample_scope) on dev 11d51e68a
REQ-253 PENDING first run 291307227100102 my-adp infra failure (0 collected, pytest SIGABRT rc=-6 in psycopg pq import_from_libpq, no test ran); resubmitted once py run 852679491407152 my-gcp
REQ-285 PENDING bulk-done part: py run 431546767556674 my-adp 6 passed 0 failed (rc2_fix_bulk_done); shell part first run 718684627009396 my-adp infra failure (FileNotFoundError npm, REQ-1471, no test ran); resubmitted once shell run 85024034317567 my-gcp (screen row: TESTS-PASS only, walk at final build)
REQ-248 PENDING first run 8120516690000 my-adp infra failure (OSError Exec format error node, REQ-1471, no test ran); resubmitted once backend run 812168204935650 my-gcp (screen row: TESTS-PASS only, walk at final build)
Created assets (D-33): none (no App, job, schema or folder created beyond CI submit runs)
WAITING 852679491407152,812168204935650,85024034317567 my-gcp read each run's raw pass counts; PASS if 0 failed and tests ran; a repeat of the npm/node/psycopg infra error is recorded as NOT-PROVABLE with the error line (REQ-1471/REQ-1460, not retried); then DONE
