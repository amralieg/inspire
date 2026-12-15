# walk445g (REQ-445 R01-R04, builder for Coordinator 78)
- Script: app/scripts/live_walk/walk445_mvp.mjs (phases build and post; reuses walklib.mjs and spawns walk634_gen.mjs for the generated App, dashboard and alert), pure parts in walk445_parts.mjs, unit test app/backend/test/walk445Parts.test.js (2 tests pass).
- Submitted with submit_walk.py on my-gcp, Discover session 1797289790010100240, App inspire-c76-walk445. Build-phase runs: 553762944472698 and 869215706852419 (selector bug, fixed), 475338454836116 and 431095049637701 (same click timeout, diagnostics added), 1068845344382558 and 915380538414145 (desktop 1440x900, stopped at the Permission Required wizard step). Laptop 1280x800 build walk not rerun: the cause is the same and is not viewport related.

START-1280 PASS run 297778288735827 TERMINATED SUCCESS, results.json: 12 rows (J01, J02, W01-W09, M01) all PASS at 1280x800, no console errors or 4xx/5xx; launched Discover session 1797292797585764822
R01 FAIL Build MVP from the review page (desktop): the wizard opens and Next works on step 1, then the wizard shows "Permission Required: go/inspire reads these source tables as the go/inspire App" and "The App cannot read its sources yet, so the build cannot start"; Next on step 2 is unreachable; shots/R01_desktop.png and fail_R01_desktop.txt in /Workspace/Users/amr.ali@databricks.com/walks/walk445g_build_desktop_20261215T001027Z and ..._20261215T001429Z
R02 BLOCKED uninstall from the Build page: needs the R01 build
R03 BLOCKED Genie in the generated App: needs the R01 build
R04 BLOCKED value in App vs SQL: needs the R01 build and a --value-sql

FINDING: the App service principal already holds USE_CATALOG, SELECT and USE_SCHEMA on the scratch catalog and SELECT plus USE_SCHEMA on the whole source schema (checked with grants get; I re-issued the schema GRANT, no change). The wizard still refuses, so the cause is not a missing source grant. Not found yet: which table or privilege the refusal names (the permission text dump came back with only the heading; the walk SP signs in as a non-admin user).
NOT WORKED ON: laptop build rerun, post phase (R02-R04), anything on my-uae or my-aws; no product code changes.
Next: read the preflight answer (POST /api/run/check) for the build in the App log or via the walk with a network capture, then fix the grant it names and rerun --phase build, then --phase post with --uc, --value-sql, --warehouse.
BLOCKED R01 wizard refuses with Permission Required although the App SP can read the source schema
