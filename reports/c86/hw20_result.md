# hw20 re-walk (REQ-538, REQ-539, REQ-540, REQ-541, REQ-542)
Build: dry-run release v1.6.2-rc.9-dry of origin/dev febd13410433e789b0c2c96cb8f1aa4083d3dae9 (contains febd13410), leak scan 0 hits. Profile my-gcp.
SUBSTITUTION: the App named in the brief (inspire-c98-wk288c106r8) does not exist on my-gcp (databricks apps get: does not exist or is deleted) and no App may be created; the installer updates the existing same-family App inspire-c98-wk288c106 (idle since 05:18Z, RUNNING) instead.
INSTALL installer run 1081939887133621 (my-gcp) submitted 16:53Z, catalog c98_wk8_inst
NOT-WALKABLE evidence so far (local, repo test commands): python app/agent/tests/test_req539_focus_spec.py + unit/req540_focus_designer_test.py + unit/req542_public_focus_spec_test.py 20 passed; shell web test/focus.test.mjs + focusSpec.test.mjs + focusJourney.test.mjs 38 passed; viz.test.mjs + vizContract.test.mjs 23 passed.
WAITING 1081939887133621 my-gcp installer run: when SUCCESS confirm databricks apps get RUNNING and served asset hash, then walk REQ-538 (walkhw20_538.mjs) at both viewports
