# hz32 result (REQ-1479, REQ-1473, REQ-1124, REQ-1151)

Build: dry-run v1.6.2-rc.9 of origin/dev 4ca26f988, profile my-aws, nothing published. Target App inspire-c98-c104w27 (existing, updated in place). Installer run 1062369091810015.
REQ-1479 NOT-WALKABLE no product surface (walk and install tooling that deletes its own scratch App); dev 4ca26f988 carries d5a37b422 and f1d61b917; proof run locally: live_walk/test/test_owned_cleanup.py 11 passed, live_walk/test/lifecyclePlan.test.mjs 25 passed incl. "REQ-1479: a walk that created an App deletes it even when an earlier step failed"
WAITING 1062369091810015 my-aws check run SUCCESS, apps get RUNNING, served hash = build hash, then walk REQ-1124/REQ-1151/REQ-1473
