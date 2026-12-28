# wkA2r1 result (REQ-AUD-03 REQ-AUD-04 REQ-AUD-05 REQ-AUD-06 REQ-AUD-07)
Walked dev: 357905845. Profile my-aws. Dry-run release v1.6.2-rc.9 built from 357905845 (leak scan 0 hits), staged in ~/c98w/wkA2/work/v1.6.2-rc.9/release.
Settings: ~/rcset_wkA2.json (catalog amr_ali_cat, warehouse 7c313dcbcd3119c1, scratch App inspire-c98-wka2, workspace folder c98wka2); python venv with databricks-sdk at ~/c98w/wkA2/it/venv (drive_install needs it); extra_leak_pattern is a never-matching placeholder (private pattern not on workers), assets must be the extracted tar folder (out/x).
Prior walks (c104w104, c104w105): none reached a walk; all stopped on "install in progress". REQ-AUD-06 earlier note: a live walk needs three identities, only one available.
Installer run 291180325935411 submitted 06:34:23Z on my-aws, still RUNNING at 06:40Z.
Install run 291180325935411 TERMINATED SUCCESS on my-aws; App inspire-c98-wka2 RUNNING (apps get: active deployment SUCCEEDED, 1 instance), URL recorded in the workspace, build from dev 357905845 (v1.6.2-rc.9).
Walks submitted on my-aws serverless (base /Workspace/Users/amr.ali@databricks.com/walks): walkaud07 run 1095433056559131, walkaud05 run 761266692570968, walkSetupSkipped run 143609612991948.
REQ-AUD-03 BLOCKED walk needs a discovery session id (not yet run); next: run discovery on the App, then walkaud03 --session <id> --unreadable <table>
REQ-AUD-04 BLOCKED not walked yet (needs journey.mjs result; to submit after the first three finish)
REQ-AUD-05 BLOCKED walkaud05 run 761266692570968 running; note walk521 fakes the unreadable catalog by page.route unless the identity truly lacks one: record AMBER if injected
REQ-AUD-06 BLOCKED not walked yet; earlier note: a live walk needs three identities, only one available
REQ-AUD-07 BLOCKED walkaud07 run 1095433056559131 running
WAITING 1095433056559131,761266692570968,143609612991948 my-aws when TERMINATED: databricks workspace export-dir the RESULTS folders (wkA2r1_walkaud07_*, wkA2r1_walkaud05_*, wkA2r1_walkSetupSkipped_*) under /Workspace/Users/amr.ali@databricks.com/walks, record PASS/FAIL per row with shots, then submit walkaud03 (needs discovery session id) and journey, then D-33 cleanup of App inspire-c98-wka2
