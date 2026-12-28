# walkwiz3 result
Base: scratch/c79_walkwiz1 plus walk-script fix 71defb315 (cherry-picked as 628ed15ad). App inspire-c79-walkwiz1 on my-adp (dev 216e52f09).
REQ-038 PASS desktop 1440x900, carried from walkwiz2: run 999248369250133 (my-adp), shot REQ-038_desktop.png, commit 71defb315
REQ-038 PASS laptop 1280x800, carried from walkwiz2: same run 999248369250133, shot REQ-038_laptop.png, commit 71defb315
Discover run 426936683876267 FAILED (no session, no use cases). Cause: W03 got 403 on POST /api/run/check ("can't read 3 source tables") because the App service principal had no grant on vibe_dryrun_smoke_v2.b4_sales.{shop,till_transaction,price_list}; W04 then timed out. Not a product bug. Fixed by granting USE CATALOG, USE SCHEMA and SELECT on those three tables to the App service principal (my-adp), then relaunched.
Discover relaunch: walk run 354007858365586 (my-adp, journey.mjs --phase start), results folder walks_c80wiz3/journeystart_20261215T014058Z in the user workspace folder.
REQ-001 BLOCKED needs a session with use cases from run 354007858365586
REQ-002 BLOCKED same
REQ-003 BLOCKED same
REQ-009 BLOCKED same
REQ-054 BLOCKED needs a built MVP (after use cases)
REQ-062 BLOCKED needs a built MVP (after use cases)
WAITING 354007858365586 when it ends, read JOURNEY_SESSION from walk.log/results.json in the folder; if the session has use cases walk REQ-001/002/003/009 in the Build wizard (#/implement/<use case>) at both viewports via walk616_wizard.mjs or rowwalk.mjs, then build an MVP for REQ-054/062
