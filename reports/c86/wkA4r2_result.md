# wkA4 (REQ-664, REQ-666, REQ-667): live walks on my-uae

Build: dry-run v1.6.2-rc.9 of origin/dev 357905845 (setup wizard skipped: defaults endpoint). Installer run 806001318185324 SUCCESS. Scratch App inspire-c98-wka4 RUNNING (databricks apps get): https://inspire-c98-wka4-3642885996758754.14.azure.databricksapps.com, catalog inspire_01 (schema _inspire, existing), workspace folder c98wka4, base /Workspace/Users/amr.ali@databricks.com/c98wka4w.
Probe run 211155471862908 SUCCESS: App holds finished runs; run 179766009262652692 (15 use cases, docs 0 = no saved docs) is the walk target.
Walk run 1002853962394688 (my-uae serverless, walkc104w63.mjs --route /#/review/179766009262652692, results in /Workspace/Users/amr.ali@databricks.com/c98wka4w/wkA4walk_20261219T063821Z).
Prior art (my-gcp r5, older dev 9e34d22eb): 664/666/667 PASS; first attempts hit 403 on docs/save (App SP lacked CAN_MANAGE on the run output folder). If 403 recurs: grant CAN_MANAGE to the App SP on that folder and resubmit once.

Rows pending the walk result: REQ-664, REQ-666, REQ-667 (PDF check offline on files/ plus in-browser download).
Scratch to delete at the end (D-33): App inspire-c98-wka4, folders c98wka4 and c98wka4w, walk/probe runs.


Walk 1002853962394688 (SUCCESS, rows read): REQ-664 FAIL, REQ-666 FAIL, REQ-667 FAIL (all 5 rows x 2 viewports FAIL: 3x 502 POST /api/inspire/docs/save, 0 files ready / 3 failed). Error was HTTP 404 "parent folder .../inspire_output/live_walk/docs_179766009262652692 does not exist" (not a 403), in the walk identity home folder; the App SP d2a2a7c1-57da-42b8-9145-a1f7a9b15131 was not in that folder ACL. Fix tried: granted the App SP CAN_MANAGE on inspire_output (object 3808672602134312), then resubmitted once.
Resubmit run 108759047618913 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wka4w/wkA4r1_20261219T064725Z.
If the same 404 recurs: first file to look at is app/backend/implementRoutes.js docs/save (~line 3995, mkdirs answers ok but import 404s on the parent).
D-33 cleanup owed: App inspire-c98-wka4, folders c98wka4 and c98wka4w, runs 1002853962394688 211155471862908 108759047618913.


Run 108759047618913 (my-uae, SUCCESS) read: results.json 10 rows (5 ids x 1440x900 desktop and 1280x800 laptop) all PASS, console errors 0, page errors 0, no 4xx/5xx besides the deliberate 404 probe GET /api/workspace/export path x (REQ-664 negative case). 3 files generated and downloaded in the browser each viewport; docs/save 404 of wkA4r1 gone after the App SP grant on inspire_output. Build v1.6.2-rc.9 of dev 357905845, App https://inspire-c98-wka4-3642885996758754.14.azure.databricksapps.com, results folder /Workspace/Users/amr.ali@databricks.com/c98wka4w/wkA4r1_20261219T064725Z (shots REQ-664..667_desktop.png and _laptop.png).

REQ-664 PASS build v1.6.2-rc.9 (dev 357905845), App URL above, both viewports: Review page, 2 use cases with no saved docs selected, Generate 3 files; save folder /Workspace/Users/<user>/inspire_output/live_walk has a user segment (not empty); the 404 read of path x shows "go/inspire could not view ...pptx: Path (x) doesn't exist." as a red problem inside the Generate documents dialog (shot REQ-664_desktop.png), console 0.
REQ-666 PASS (offline file check of the browser-downloaded PDF, run 108759047618913 files/): catalog PDF 17 pages, 0 image objects and 0 Do/BI image operators, 17 content streams with text (Tj) and vector path operators (re/l/c fill), 8 base fonts, real selectable text 15-356 words per page; walker row PASS both viewports. Not done: rendering the PDF in a browser viewer at 400% zoom.
REQ-667 PASS (offline text read of the same PDF, page 3 of 17, one page): Executive Summary has the opportunity ($150K a year from 2 use cases, 100% in the top 2), the story, what go/inspire did, where to start with value per use case ($89.8K, $60K), next step (first version, confirm data, build, measure) and a Risks line (estimated value not promised). Observations for the owner, not failures: the story names Call Customers Likely to Lapse Soon, Nudge New Buyers to Reorder, Catch Orders Priced Below Norm, which are not among the 2 selected use cases; typo "better-- targeted"; the Risks section is the value disclaimer only.

D-33 cleanup done on my-uae: App inspire-c98-wka4 deleted (state DELETING), workspace folders c98wka4 and c98wka4w deleted (list shows none); runs 1002853962394688 211155471862908 108759047618913 are finished records (no job, alert, dashboard or Genie space created). Nothing destructive skipped.
DONE 357905845 PASS REQ-664 REQ-666 REQ-667 FAIL none
