FIXED f5bbe8615 backend/test/exactJsonSites.test.js (agentPublish.js notebookInfo used a bare JSON.parse; now parseExactJson)
FIXED f5bbe8615 backend/test/inspireSetup.test.js x4 (deploy removes older bundles; started before new bundle; user scopes; builder SP): installer COMPUTE_WAIT_MINUTES was defined by tuple unpacking, which the test loader cannot extract (NameError); now four plain assignments. Verified 18 pass in exactJson+inspireSetup run before the SP-grant test below.
FIXED f5bbe8615 backend/test/pluralText.test.js (walk593g3, walk594h reworded without "(s)")
FIXED f5bbe8615 backend/test/tabNames.test.js (walk427, walk441, walk529.test comments now say Review page)
FIXED f5bbe8615 backend/test/showcaseRoutes.test.js (probe104 dropped two absent routes; walk433 deleted: it asserted score-refine routes answer, the feature was removed by REQ-523, referenced only by old reports)
STALE backend/test/inspireOwnIdentity.test.js "identity rides the implement job parameters": REQ-1478 (9fed84970) made sanitizeInspireNotebookJobParams throw 400 without 00_business_name; this test's fixture has none. Its own REQ-1478 test requires the throw for {}, so the fixture needs a business name (no assertion change); needs Opus-approved edit.
STALE backend/test/req593ReadableTables.test.js REQ-593d/593e: same cause (fixture lacks 00_business_name).
STALE backend/test/tableRelationships.test.js x2 (job params carry the joins; no join sends no 18_table_relationships): same cause.
STALE backend/test/inspireSetup.test.js "installer gives the app service principal volumes, CREATE MODEL ...": REQ-1476 (d21425490) added mkdirs/get-status/CAN_MANAGE PATCH for /Users/<u>/inspire_output; the expected patched list at inspireSetup.test.js:~213 lacks those 3 calls (REQ-1476 added its own python test only). Needs 3 expected entries added.
OPEN backend/test/repoRoot.test.js x2: dev tracks root entries reports/ and walks/ (217 files), the test allows only CLAUDE.md, LICENSE, README.md, app, inspire_installer.py. The brief itself requires reports/c86/ results, so this is a process conflict: either move reports/ and walks/ out of dev (or off dev root) or the allowed list changes; not a code fix.
Not run locally: user-scopes test (inspireSetup) not separately re-checked beyond the failure list above; full node suite runs on GitHub CI for this branch.
DONE f5bbe8615
