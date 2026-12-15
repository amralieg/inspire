# int6high result (REQ-1258): integration branch fix/c84_int6high, built from origin/dev a35464e58

Cherry-picks use `-x -X no-renames` (the blob-less clone cannot fetch old blobs for rename detection). frontend/dist is excluded from every pick and rebuilt once in the last code commit. No conflicts in any pick other than the dist hashes.

| id | commits brought in (dev SHA from -x) | conflicts | tests run (raw: all passed) | src +/- | tests +/- |
|---|---|---|---|---|---|
| C72-SELECTALL-NO-INFOGRAPHIC | 858d8ac51, 98c2f77e2 | dist only, dropped and rebuilt | frontend c28Dialog + upg05OtherFiles: 24/24 | 25/11 | 25/3 |
| C78-AUD03-W05-TECHTABLE | 2e7745f2d | none | backend d2ScopeClassify + walkNextGate: with req593a 27/27 | 37/10 | 60/0 |
| C78-DEV-RED-REDACT | dad3ed802 | none | installer test_setup+test_local_files+test_read_catalogs: 172 passed | 0/0 | 15/1 |
| C78-SETUP-STUB-CONNECTTIMEOUT | 15bd4562f | none | same 172 passed | 0/0 | 26/6 |
| C78-CI-TMP-COLLISION | 600298f0b | none | agent v110, v111, v130, v140, v163 scripts exit 0; installer 172 passed | 17/2 | 44/4 |
| C78-INSTALL-COMPUTE-WAIT | ae96e8421 (first attempt hit an index race, re-picked) | none | installer 172 passed (incl. 2 new fail-first tests) | 38/27 | 31/1 (1 literal, D-C84-1) |
| REQ-593 identity (593a) | 3699aae24 | none | backend req593a_identity: pass | 0/0 | 0/1 (SP_ALLOWED entry removed, as the fix's own change) |

Totals vs origin/dev excluding dist and reports: 328 added / 62 removed lines (tests 201/11).

## Decision needing the coordinator (not done)
cd991b25a deployment-SUCCEEDED wait (5 -> 20 min): dev's `_deploy_once` still gives up after 30 polls x 10 s = 5 min. Porting it requires changing the expected value of the decided test `test_a_deployment_that_never_finishes_fails_instead_of_saying_deployed` ("after 5 minutes" -> "after 20 minutes"), which D-C84-1 does not cover (it covers only the compute test). Not ported; needs an Opus-approved D-C84-n, then a 15-line port with its own fail-first test.

## Regen
- `node scripts/bundle-agent-notebook.mjs` leaves no diff; both notebook copies cmp-identical, 5,896,057 bytes each (< 6,000,000); every code cell ast.parse OK.
- `npm run build` in app/frontend OK; dist committed in "chore: rebuild frontend dist".
- `node --test backend/test/noCompanyNames.test.js`: 9/9 pass.
- Leak grep over added lines (emails, /home, /Users, workspace hosts, /Workspace paths): none.
- Not run here: full CI (coordinator runs it on serverless); embed-script check has no separate script in this tree (bundle + cmp + ast cover the notebook embed).

BLOCKED-PARTIAL: six fixes + 593a integrated; deployment-wait port waits for a test-literal decision.
