# walkwiz5 result
Base: scratch/c79_walkwiz1 plus walk-script fix 71defb315 (cherry-picked as 628ed15ad). App inspire-c79-walkwiz1 on my-adp (dev 216e52f09).
REQ-038 PASS desktop 1440x900, carried from walkwiz2: run 999248369250133 (my-adp), shot REQ-038_desktop.png, commit 71defb315
REQ-038 PASS desktop 1440x900, carried from walkwiz2: run 999248369250133 (my-adp), shot REQ-038_desktop.png, commit 71defb315
REQ-038 PASS laptop 1280x800, carried from walkwiz2: same run 999248369250133, shot REQ-038_laptop.png, commit 71defb315
Walk run 860242351331218 (my-adp) SUCCESS; JOURNEY_SESSION=1797327412483716175; it launched Discovery job run 536081525234167 (job 60236232541699) at 09:37Z. At 09:44Z that run was still RUNNING (Monitor showed Setup, no use cases yet), so there is no use case to open in the Build wizard.
REQ-001 BLOCKED Discovery run 536081525234167 not finished, no use case yet
REQ-002 BLOCKED same
REQ-003 BLOCKED same
REQ-009 BLOCKED same
REQ-054 BLOCKED needs a built MVP (after use cases)
REQ-062 BLOCKED needs a built MVP (after use cases)
WAITING 536081525234167 (my-adp Discovery run of session 1797327412483716175, App inspire-c79-walkwiz1); when SUCCESS pick a use case id from the session, walk REQ-001/002/003/009 in the Build wizard (#/implement/<use case>) at 1440x900 and 1280x800 via walk616_wizard.mjs or rowwalk.mjs (submit_walk.py --base /Workspace/..., '--' before script args), then build an MVP for REQ-054/062
