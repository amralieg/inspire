# mvp766 result (REQ-766, REQ-1233)
Build: origin/dev 13275e3df (agent v1.6.2), installed through the workspace installer (run 232721582281286 SUCCESS; first run 828165116808761 failed only on App compute still STARTING, resubmitted once ACTIVE) into new scratch App inspire-c98-mvp766 on my-gcp. No service-principal job running before install. Assets tar reused from an earlier build of the same version (public host blocked, not worked around).
INSTALL PASS /api/defaults 200, agentVersion v1.6.2, envSkipsSetupWizard=true (probe run 48746588411561).
Reusing an earlier discovery session gave 403 on the new App (run 647232061967884); fresh discovery submitted (run 1782259178993).
Fresh discovery launched by walk run 1782259178993 (10 wizard rows PASS desktop): session 1797553890529648258, discovery job run 385691227966830 RUNNING.
Discovery job run 385691227966830 TERMINATED SUCCESS. Build MVP started by walk run 105226523627207 on use case "Protect Revenue from Order Status Drift": B01 wizard list, B02 wizard steps, B03 start PASS (desktop); the row read "Building..." at 00:54. B04/B05/B06 FAIL only because I capped the wait at 1 min (REQ-1088), not a build failure.
REQ-766 NOT-WALKED (needs the built MVP App). REQ-1233 NOT-WALKED (same).
Not done: REQ-766 and REQ-1233 live rows, cleanup (D-33): App inspire-c98-mvp766 and workspace folders c98mvp766 still exist; delete them after the walks. Grants given to the App SP on the shared fixture schema (read only).
Next: when the MVP row reads Open MVP, run mvp.mjs --session 1797553890529648258 --uc "Protect Revenue from Order Status Drift" --no-start to read the Open MVP URL, then WALK_APP=<built MVP App URL> walk766.mjs and walkgenie.mjs (both viewports), fix any FAIL with a fail-first test, then delete App and folders.
WAITING 105226523627207 Build MVP build in progress; walk the built MVP App with walk766.mjs and walkgenie.mjs, then clean up
