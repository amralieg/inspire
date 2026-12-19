REQ-593a FIXED scratch/c98_q593ag7 b27a6ed39 already on origin/dev: e21f599ea (unreadable table never Accessible or tickable, names who to ask for SELECT), 5c8261d21 (line wraps at 1280), 68d8901df (frontend rebuild), merged in 13eaa77b0; earlier builder q593a confirmed the same (92c9a45ed). No new code needed; no duplicate row.
REQ-593a local PASS node --test req593aAllowedReasons.test.js req593a_identity.test.js on origin/dev b27a6ed39: 8 tests, 8 pass, 0 fail.
REQ-593a serverless proof SUBMITTED run 1005663339511410 on my-aws, suite backend, files backend/test/req593*, sha b27a6ed395526c2791a7179cc053d30f7a29f98e.
REQ-593a live walk NOT-WALKABLE now (REQ-AUD-16: the walk is the last step on the final build; needs a second non-owner identity). Nothing created, nothing to delete (D-33).
WAITING 1005663339511410 my-aws read the run result (databricks runs get --profile my-aws), record PASS/FAIL line with the run id, then write DONE b27a6ed39
