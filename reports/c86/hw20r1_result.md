# hw20 re-walk (REQ-538, REQ-539, REQ-540, REQ-541, REQ-542)
Build: dry-run release v1.6.2-rc.9-dry of origin/dev febd13410433e789b0c2c96cb8f1aa4083d3dae9 (contains febd13410), leak scan 0 hits. Profile my-gcp.
SUBSTITUTION: the App named in the brief (inspire-c98-wk288c106r8) does not exist on my-gcp (databricks apps get: does not exist or is deleted) and no App may be created; the installer updates the existing same-family App inspire-c98-wk288c106 (idle since 05:18Z, RUNNING) instead.
INSTALL installer run 1081939887133621 (my-gcp) submitted 16:53Z, catalog c98_wk8_inst
NOT-WALKABLE evidence so far (local, repo test commands): python app/agent/tests/test_req539_focus_spec.py + unit/req540_focus_designer_test.py + unit/req542_public_focus_spec_test.py 20 passed; shell web test/focus.test.mjs + focusSpec.test.mjs + focusJourney.test.mjs 38 passed; viz.test.mjs + vizContract.test.mjs 23 passed.
hw20r1: first installer run 1081939887133621 FAILED on infrastructure (App had a pending deployment under 20 min: 'Cannot deploy app ... pending deployment in progress'). hw20 work folder was lost, so the release was rebuilt (dry-run v1.6.2-rc.9-dry from branch tip, leak scan 0 hits) and reinstalled on my-gcp.
INSTALL installer run 650806018653168 (my-gcp) SUCCESS; App inspire-c98-wk288c106 RUNNING, active deployment 2026-12-19T17:14:47Z https://inspire-c98-wk288c106-8259555029405006.gcp.databricksapps.com
REQ-538 walk run 81077349539426 (my-gcp, ready session 1797683900980526253, results /Workspace/Users/amr.ali@databricks.com/walks_hw20r1/hw20r1_20261219T171804Z)
WAITING 81077349539426 my-gcp walk REQ-538 result: export results folder, record PASS/FAIL + served hash vs build + shots; then NOT-WALKABLE evidence for 539-542 or walks, cleanup, DONE
