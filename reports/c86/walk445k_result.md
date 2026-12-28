# walk445k (REQ-445 MVP post phase and W09 500 recheck), continues walk445i, branch scratch/c90_walk445k
R00 PASS MVP build job run 460195003728317 TERMINATED SUCCESS (from walk445i)
CAUSE of the failed post walks 969944589822118 (desktop) and 772521223564291 (laptop): HARNESS. The walks ran to the end (rc=1 only because rows were FAIL); the built MVP "Rebalance Regional Lead Allocation" delivered a Genie Agent and a Notebook, the Build page marks App "Not in this MVP", and the App renders Open App only when app_url exists (ImplementPage.jsx:1992, correct), while walk445_mvp.mjs R01 required the Open App link. R02 uninstall ran in both walks at once with the dialog still open after 5 min (not yet judged: re-run alone). No App defect found yet.
FIX (harness only): walk445_mvp.mjs R01 passes on a Ready MVP with Open App or a live delivered asset (commit pushed on scratch/c90_walk445k)
R01 BLOCKED post walks resubmitted with --keep: 193215521441443 (desktop), 570844522769585 (laptop) on my-aws; results /Workspace/Users/amr.ali@databricks.com/walks/post445k_{desktop_20261216T005050Z,laptop_20261216T005101Z}
R02 BLOCKED W09 500 recheck: read badResponses in both results.json; no 4xx/5xx and no repro is PASS
R03 BLOCKED no App in this MVP (Genie Agent and Notebook only): Genie-in-App walk cannot run on this build
NOT WORKED ON: D-33 cleanup until rows are recorded; separate uninstall walk (run once, alone, after the two --keep runs); other REQ rows; Medium or lower issues
WAITING 193215521441443,570844522769585 when TERMINATED read results.json (R01 per viewport, badResponses for W09), then one uninstall walk without --keep, then D-33 cleanup
