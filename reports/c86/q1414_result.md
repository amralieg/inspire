# q1414 result (REQ-1414)
Step 1: origin/dev already satisfies the root-cause part of the row. Fix f72623785 (implement_app_page_sources skips a result table's companions, so no App-owned scope view rewrites the card dataset read) is on dev as merge 7bcbff8f1, with its fail-first test in c47_shared_app_sibling_page_test.py. No new code from this branch.
Evidence the fix works live: build 13275e3df (contains 7bcbff8f1, verified by merge-base) installed on my-gcp as scratch App inspire-c98-mvp766; its MVP build job run 689113664025119 TERMINATED SUCCESS (the failure REQ-1414 reported was the MVP run failing the page check), Open MVP B04 and B05 PASS (walk run 957458514289726). Source: reports/c86/mvp766_result.md at 7d7fdc2af.
REQ-028 q1 (first Genie answer) PASS at 1440x900 and 1280x800: 175 chars, no table (walkgenie run 836172274772203).
REQ-028 q2 (table question) NOT PROVEN: FAIL in that walk because the built MVP Genie panel read "Genie off: space failed". That is a separate build issue (also B06 Dashboard and Alert not green), not shown to share REQ-1414's cause; it needs its own row.
Not done here: no new install or MVP run (an MVP build took about 1 hour, REQ-1088); no walk by this session; nothing created, so no D-33 cleanup from q1414. The Apps inspire-c98-mvp766 and inspire-live-walk-order and folder c98mvp766 from the mvp766 session are still owed cleanup by that session.
REQ-1414 FIXED 7bcbff8f1 on origin/dev (fix f72623785); live: MVP build SUCCESS on 13275e3df, q1 PASS both viewports, q2 unproven (Genie space failed, separate)
DONE 7bcbff8f1
