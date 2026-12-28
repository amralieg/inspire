# ci_triage2 result (REQ-608, REQ-800, REQ-445)

Premise check: scratch/c74_opus800 (head 5c1aa8c85) is fully an ancestor of origin/dev; scratch/c72_fixgen3 differs from origin/dev only by one docs file (its code, up to 98a2be49e3, is in dev). Both merge cleanly into origin/dev (no conflicting files). Neither needs a fix branch.

Baseline: dev run 1058177750927259 (my-aws, 5f380d04ef). Reds = tasks with no successful attempt: backend_1-4of4, checks_1of1, frontend_35, 43, 56, 57, 58, shell_3of12.

scratch/c74_opus800 CI 979752966892884 (my-gcp, 5c1aa8c853) NEW-REDS frontend_36of64 frontend_37of64 frontend_39of64 frontend_41of64 frontend_42of64 frontend_47of64 frontend_59of64 python_7of16 (plus backend_2of4 extra test, same task as baseline red)
- frontend_36, 39, 41, 42, 47, 59: BRANCH-CAUSED fixed on dev 26cb2dba4 (in origin/dev, not on the branch). Commit 78455bf23 (REQ-608, no write on load for a view-only user) makes the pages read mayEdit; the test session fixtures did not carry it, so value-run rows never appeared (waitFor timeouts, "expected N01-U03, got []"). 26cb2dba4 adds mayEdit to reqAud01cAutoValue.ui.test.mjs and reviewFixtures.js. Evidence: opus800m CI 944112029327061 (my-aws, 26e7a6806f = c74 head + that fix + other dev merges) passes all six. Not isolated by a local run (no node_modules here); the fix commit's own message names REQ-441 Retry and the Monitor case-plan tests, the others share reviewFixtures.
- frontend_37 (REQ-806 w63Scale600): NOT-CAUSED, same red on dev run 1058177750927259 attempt 0 (passed on retry there; red on opus800m run 944112029327061 too).
- python_7of16 (test_c66_agent_nameerr, DID NOT RAISE): NOT-CAUSED, same red on dev-sha run 444620211778402 (my-gcp, 5f380d04ef, both attempts).
- backend_2of4 extra "installer ... Python tests" (PermissionError on a fixed /tmp/feat420_app.yaml, test_local_files 0 != 1): NOT-CAUSED by code (no app/installer diff vs dev 5f380d04ef); the same test is red on run 944112029327061 (my-aws, opus800m, dev code). Caveat: that run is a branch run, not a pure dev run, and passed on baseline; a fixed /tmp path shared by parallel shards is the likely cause. Not fixed (not branch-caused).
- backend_1-4of4, checks_1of1, frontend_35: in baseline too, same tests.

scratch/c72_fixgen3 CI 752803741288744 (my-gcp, 98a2be49e3) NEW-REDS none after matching: backend_1-4of4, checks_1of1 are baseline reds; frontend_36of64 fails "a double Build from two tabs of one person starts one build", the same test red in baseline frontend_35of64 (shard moved): NOT-CAUSED, dev run 1058177750927259. 98a2be49e3 is an ancestor of the baseline sha.

Not worked on: no walks, no merges, backend reds shared with dev (not investigated), the /tmp collision (not fixed).

DONE 48c407d6b
