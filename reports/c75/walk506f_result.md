# walk506f (REQ-506 generated App overhaul)

ROW LIST (from ledger REQ-506, Amr 11-23 12:28):
R01 generated App has a simple layout with few side tabs (count recorded; PASS at 6 or fewer)
R02 business gain shown at the top next to the user name
R03 Genie chat answers with rich UI (buttons, lists, comparisons or graphs), not only text
R04 gamification across users visible (leaderboard or score)
R05 each resolved record shows how much the business gained
Walk script: app/scripts/live_walk/walk506_gen.mjs (one check and one screenshot per row, R0n_<viewport>.png, both viewports; syntax-checked, not yet run).

R01 BLOCKED no generated App exists yet: Build MVP job 1083743443988395 run 799241362339752 (go/inspire - MVP - AI002UC002, started 23:38Z) is still RUNNING at 00:21Z (stage AI002UC002-preview-validation run 771028137640833, RUNNING). Run 888106907567242 only clicked Start in the wizard (build.json started:true); it is not the App. No App with a description naming AI002UC002 exists on my-gcp. 1440x900 and 1280x800 not walked.
R02 BLOCKED same cause
R03 BLOCKED same cause
R04 BLOCKED same cause
R05 BLOCKED same cause
NOT WORKED ON: product fixes; walks of any App other than the MVP from this build; my-uae and my-aws.

WAITING 799241362339752 coordinator: when it is TERMINATED SUCCESS list apps on my-gcp created after 23:38Z with description naming AI002UC002 (get the URL), then python3 submit_walk.py (from c78_walk634i) --profile my-gcp --app <URL> --base /Users/amr.ali@databricks.com/walks walk506_gen.mjs w506f
