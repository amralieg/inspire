# mvp766 result (REQ-766, REQ-1233)
Build: origin/dev 13275e3df (agent v1.6.2), installed through the workspace installer (run 232721582281286 SUCCESS; first run 828165116808761 failed only on App compute still STARTING, resubmitted once ACTIVE) into new scratch App inspire-c98-mvp766 on my-gcp. No service-principal job running before install. Assets tar reused from an earlier build of the same version (public host blocked, not worked around).
INSTALL PASS /api/defaults 200, agentVersion v1.6.2, envSkipsSetupWizard=true (probe run 48746588411561).
Reusing an earlier discovery session gave 403 on the new App (run 647232061967884); fresh discovery submitted (run 1782259178993).
Fresh discovery launched by walk run 1782259178993 (10 wizard rows PASS desktop): session 1797553890529648258, discovery job run 385691227966830 RUNNING.
Not done: Build MVP, REQ-766 and REQ-1233 live rows, cleanup (App inspire-c98-mvp766, workspace folders c98mvp766 still exist; D-33 pending).
WAITING 385691227966830 when it ends: mvp.mjs --session 1797553890529648258 --vp desktop to start Build MVP (REQ-1088: submit, WAITING on the build run), then walk766.mjs and walkgenie.mjs on the built MVP App, then delete App and folders
