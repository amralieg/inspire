# f330 result (REQ-330)
REQ-330 FIXED e885ca4e7 (on dev; base 5936e0b6b) test app/agent/tests/unit/f12_genie_answer_test.py (+ v211_genie_agent_test, c47pin_req219_test: 58 pass on this base) READY-TO-WALK. No new code needed (case a): headers over their own values, tab dump dropped, no "Asked Genie:" opening in the answer text (the remaining "Asked Genie:" strings are the progress-step label, mapped to "Asking Genie" in genieAnswerView.test.mjs).
Build: dry-run v1.6.2-rc.9 from 5936e0b6b (leak scan 0 hits). Install onto existing App inspire-c98-wb77 (my-aws) submitted, installer run 137488466911355.
Walk not done: needs the install to finish, then an in-place MVP rebuild of an existing generated App and walkask330.mjs at 1440x900 and 1280x800; the prior wk03 walk was blocked on a discovery-fixture grant (scripts/grant_walk_identity.py).
Created, to delete before DONE (D-33): none (App wb77 pre-existing; not deleted).
WAITING 137488466911355 my-aws check installer run result (python databricks jobs get-run), then MVP in-place rebuild + walkask330.mjs --hash <built index-*.js> at both viewports
