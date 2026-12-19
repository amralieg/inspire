# hz32 result (REQ-1479, REQ-1473, REQ-1124, REQ-1151)

Build: dry-run v1.6.2-rc.9 of origin/dev 4ca26f988, profile my-aws, nothing published. Target App inspire-c98-c104w27 (existing, updated in place). Installer run 1062369091810015.
REQ-1479 NOT-WALKABLE no product surface (walk and install tooling that deletes its own scratch App); dev 4ca26f988 carries d5a37b422 and f1d61b917; proof run locally: live_walk/test/test_owned_cleanup.py 11 passed, live_walk/test/lifecyclePlan.test.mjs 25 passed incl. "REQ-1479: a walk that created an App deletes it even when an earlier step failed"
Check (hz32r1): run 1062369091810015 TERMINATED SUCCESS on my-aws; apps get inspire-c98-c104w27 = RUNNING, compute ACTIVE; no run of the App's service principal active. Built hash index-5klVLS2m.js (dry-run v1.6.2-rc.9 of dev 4ca26f988). No App created or deleted by this session.
WAITING 847114127806019 my-aws read results.json of walk461 in /Workspace/Users/amr.ali@databricks.com/c98hz32r1/walks/hz32r1_20261219T190851Z (served asset = index-5klVLS2m.js, both viewports, 0 errors), then walk REQ-1124/REQ-1151 on a built MVP App and REQ-1473 on a regenerated use-case run
