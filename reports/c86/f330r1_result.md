# f330 result (REQ-330)
REQ-330 FIXED e885ca4e7 (on dev; base 5936e0b6b) test app/agent/tests/unit/f12_genie_answer_test.py (+ v211_genie_agent_test, c47pin_req219_test: 58 pass on this base) READY-TO-WALK. No new code needed (case a): headers over their own values, tab dump dropped, no "Asked Genie:" opening in the answer text (the remaining "Asked Genie:" strings are the progress-step label, mapped to "Asking Genie" in genieAnswerView.test.mjs).
Build: dry-run v1.6.2-rc.9 from 5936e0b6b (leak scan 0 hits). Install onto existing App inspire-c98-wb77 (my-aws) submitted, installer run 137488466911355.
Walk not done: needs the install to finish, then an in-place MVP rebuild of an existing generated App and walkask330.mjs at 1440x900 and 1280x800; the prior wk03 walk was blocked on a discovery-fixture grant (scripts/grant_walk_identity.py).
Created, to delete before DONE (D-33): none (App wb77 pre-existing; not deleted).
f330r1: installer run 137488466911355 on my-aws is TERMINATED:SUCCESS (v1.6.2-rc.9 dry-run on existing App inspire-c98-wb77). Not DONE: REQ-330 has no walk yet, so it is not PASS.
f330r1: no built MVP App with a Genie agent exists to walk. Builder wb77r7 is building one on the same App and session (run 391100383201582, my-aws, mvp.mjs on session 1797686186099262962). A second build on that session would collide, so none was started here.
f330r1: walkask330.mjs only takes --mvp-url and does not check the served hash; the next session must add a served-hash = built-hash row (as mvpvalue.mjs V00 does) before the walk counts.
Created, to delete before DONE (D-33): none (App wb77 pre-existing; not deleted).
WAITING 391100383201582 my-aws when wb77r7 reports Open MVP on session 1797686186099262962 (read its results.json under c98wb77/wb77r7mvp_20261219T134439Z), run walkask330.mjs --mvp-url <built MVP App url> via submit_walk.py at both viewports with the served hash checked against the built index-*.js, one row line and push per viewport
