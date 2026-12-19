# q456statusg7 result (continues q456status, r1, r2)

REQ-456-status ALREADY-SATISFIED on origin/dev: fix 9b350764d grants USE CATALOG and USE SCHEMA to `account users` on every data catalog and a refused GRANT stops the install with the exact GRANT; later commits 5da955468, 1d875e1d8, 68ccfffbd, b93a05eed extend it. Tests: app/installer/test/test_setup.py (account_users tests, fail-first on dev). No code change on this branch.
Earlier live proof (branch scratch/c98_q456statusr2, a6bd2ec12, build dev 92c9a45ed): install run 601316046936267 SUCCESS, SHOW GRANTS lists account users with USE CATALOG + USE SCHEMA, walk run 155322016622103 PASS at 1440x900 and 1280x800 (0 console errors, no 4xx/5xx); scratch assets deleted (D-33). Not verified there: served asset hash vs build.
Step 3 now: one serverless installer-suite run on my-aws of origin/dev 0c118ff2ace99510603f7b2ce829a4500a86e9fb, file test_setup.py: run 997223634725697.
Created by this session: nothing to delete (no App, job, alert, dashboard or Genie space; one-time CI submit run only).
REQ-456-status PASS(unit, dev) 0c118ff2a: serverless run pending
WAITING 997223634725697 my-aws read the run result; if TERMINATED:SUCCESS with test_setup passing, replace this line with "REQ-456-status PASS <run id>" and write DONE <sha>
