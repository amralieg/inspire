# walkwiz4 result
Base: scratch/c79_walkwiz1 plus walk-script fix 71defb315 (cherry-picked as 628ed15ad). App inspire-c79-walkwiz1 on my-adp (dev 216e52f09).
REQ-038 PASS desktop 1440x900, carried from walkwiz2: run 999248369250133 (my-adp), shot REQ-038_desktop.png, commit 71defb315
REQ-038 PASS laptop 1280x800, carried from walkwiz2: same run 999248369250133, shot REQ-038_laptop.png, commit 71defb315
Run 354007858365586 FAILED at W03 (403 POST /api/run/check). Root cause: the run check reads source tables as the calling user (walk service principal 0d4c78d5-d396-495b-ba46-10076e4dfad9 in secret scope inspire_walk), not as the App SP, so the earlier App-SP grant did not help. Fixed on my-adp: USE CATALOG, USE SCHEMA, SELECT on the b4_sales schema granted to the walk SP; relaunched.
REQ-001 BLOCKED needs a session with use cases from run 860242351331218
REQ-002 BLOCKED same
REQ-003 BLOCKED same
REQ-009 BLOCKED same
REQ-054 BLOCKED needs a built MVP (after use cases)
REQ-062 BLOCKED needs a built MVP (after use cases)
WAITING 860242351331218 (my-adp, journey.mjs --phase start, 4 tables, results /Workspace/Users/amr.ali@databricks.com/walks_c80wiz4/journeystart_20261215T093458Z); when SUCCESS read JOURNEY_SESSION from walk.log, then walk REQ-001/002/003/009 in the Build wizard at both viewports, then build an MVP for REQ-054/062
