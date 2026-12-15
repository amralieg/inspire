Build c7841cd1b (dev) on my-gcp App inspire-c81-walkdevhi4 (https://inspire-c81-walkdevhi4-8259555029405006.gcp.databricksapps.com), App SP had no running install; walk branch merged with origin/dev.
Probe SHA 19fe18b33 (walklib.mjs POST /api/* `requestfinished` hook -> log.routes `route,ms`; routetiming.mjs routeSummary at the 3000 ms bar; journey.mjs writes meta.c67 into results.json). Test SHA 19fe18b33: app/scripts/live_walk/test/routetiming.test.mjs, 3 tests, 0 pass / 3 fail against a stub helper, 3 pass / 0 fail with the real one.
Journey start with probe: desktop 1440x900 run 151014494246766 (12/12 rows PASS, session 1797332671289893906), laptop 1280x800 run 1092403073744297 (12/12 rows PASS). 0 console errors, 0 4xx/5xx.
Per-route slowest POST ms (desktop / laptop), bar 3000:
/api/inspire/runplans/launch 8013 / 8017 OVER
/api/run/check 5890 / 6512 OVER
/api/inspire/domains/propose 3272 / 3176 OVER
/api/inspire/scope/classify 2119 / 2504 ok
/api/relationships 1238 / 1477 ok
/api/inspire/plan/advance 971 / 1020 ok
/api/access-request/check 207 / 232 ok
/api/output-folder/check 189 / 160 ok
C67-START-SYNC-ROUTES desktop FAIL launch 8013 ms, run/check 5890 ms, domains/propose 3272 ms are over the 3000 ms bar (run 151014494246766, results meta.c67)
C67-START-SYNC-ROUTES laptop FAIL launch 8017 ms, run/check 6512 ms, domains/propose 3176 ms are over the 3000 ms bar (run 1092403073744297, results meta.c67)
C66-C47004-CHIP desktop BLOCKED Discover run 99247761209575 ended SUCCESS, but the row needs a generated App (the chip is the shell /api 500 on ModuleNotFoundError, shell_db.py:193); no Build MVP walk script exists in live_walk and the row definition is not in the public ledger
C66-C47004-CHIP laptop BLOCKED same; Discover run 870690896569634 SUCCESS
C72-GENAPP-NODECISION desktop BLOCKED needs Build MVP on a finished session (over the 5 min limit, REQ-1088) and the decision check is not defined in the public repo
C72-GENAPP-NODECISION laptop BLOCKED same
Cleanup (D-33): nothing deleted; kept App inspire-c81-walkdevhi4, workspace folders walks_devhi4, walks_devhi5 and c81_walkdevhi4_install on my-gcp for the C66/C72 follow-up. The two new journey runs above also launched Discover jobs from this App (still to finish or stop).
Open: next step is a Build MVP walk (new script) on session 1797331839930268433 or 179733177177372205, with the C66/C72 row definitions supplied by the coordinator.
BLOCKED C66/C72 need Build MVP plus row definitions not in the repo; C67 FAIL on 3 routes over 3000 ms
