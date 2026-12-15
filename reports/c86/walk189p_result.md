# walk189p: REQ-189 V02/V03 show phase on my-gcp, App inspire-c80-walk634n (UC003), no product code changed
Run 585150183809961 (UC003 v5 build) was TERMINATED / SUCCESS before the show phase. Show phase run exactly as in walk189o_result.md (--phase show --marker ZEBRAQ), desktop run 604820008903199 (1440x900), laptop run 221420642397305 (1280x800), 0 console errors, 0 4xx/5xx, shots V03_shows_{desktop,laptop}.png in the workspace results folders.
REQ-189_V03_shows_desktop FAIL "ZEBRAQ" not on the generated App (https://inspire-live-walk-customer-4-8259555029405006.gcp.databricksapps.com/#/ai009uc003/genie, Genie view loaded, no marker); run 604820008903199, base 4ef87f6f65
REQ-189_V03_shows_laptop FAIL same message at 1280x800; run 221420642397305
REQ-189_V02_vibe_send_desktop FAIL the click started v5 (run 585150183809961, SUCCESS, spec_version 5) but its vibe is not visible on the generated App
REQ-189_V02_vibe_send_laptop NOT RUN (desktop V02 does not pass; laptop show phase FAIL as above)
FINDING (High, unconfirmed root cause): generated App inspire-live-walk-customer-4 shows update_time 2026-12-15T12:31Z, hours BEFORE v5 ended (~19:50Z), so the v5 build did not redeploy it, or the vibe never entered spec v5. Next: read the v5 run output for the deploy step and the spec v5 text for ZEBRAQ (Opus/hard), then rerun --phase vibe with a new marker.
CLEANUP (D-33): created no App, job, Genie space, dashboard or alert beyond two one-time walk runs; my workspace results folder c86_walk189p deleted. App inspire-c80-walk634n NOT deleted: the brief said delete once V02 and V03 pass; they FAIL and the App is needed to diagnose and rerun. Delete command when finished: databricks apps delete inspire-c80-walk634n --profile my-gcp
NOT WORKED ON: root-cause fix, other rows.
BLOCKED V02/V03 FAIL, deploy of v5 to the generated App not visible
