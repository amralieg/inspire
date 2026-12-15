# fix585r9c (REQ-585 R9, REQ-1234)

Check 1, cause of run 942159706611946 (my-gcp, tasks 207290555211728 and 945331043080597, both "walk"):
HARNESS FAULT. The Classify step excludes the four dev-named walk tables by design ("0 in, 4 out, 0 changed by you", "Switch at least two tables in to go on"),
so Next stayed disabled. The walk waited 120 s, then its click timed out at 20 s. Evidence: probe run 183690496583645 dump (dialog text, Next disabled=true,
wizard-open flag=1, no reload, no navigation after the wizard opened). The REQ-1234 fix is in the deployed asset (index-CIuzZbEh.js writes inspire_wizard_open). Product unchanged.

R9 harness fix: walk moves the tables to Included on Classify (Select all, Include selected). Commit 61e936c45 on fix/c86_fix585r9c (walk only, no product change, notebooks cmp equal, noCompanyNames 9/9).

RAG per check
- 🟢 Check 1 cause named with evidence (harness: dev-named tables excluded, Next disabled).
- 🟢 Walk fix: rerun run 701286644674470 reaches Start on both viewports (a Monitor URL was reached; sessions 1797367009975683447 run 49346901275831, plus the desktop launch).
- 🔴 R9_progress_desktop (1440x900) FAIL: 'Labelling tables: n of N tables' never shown while the launch was pending (polled every 0.5 s). Run 701286644674470.
- 🔴 R9_progress_laptop (1280x800) FAIL: same failure, same run.
- 🟢 R8A and R8B PASS on both viewports (same run).
- 🟢 Discover runs started by this task cancelled: 989645243762181, 49346901275831, plus my probe walk 183690496583645.

R9 is still open. Code: StartWizard.jsx:396 shows the text only while progress.total > 0 and progress.done < progress.total. With 4 tables the labelling
may finish before the first 0.5 s poll, or the progress source reports nothing. Not yet determined, no product change made. Next step: read the progress feed
(R9 walk with a larger scope, or a UI test that feeds progress 1 of 4) before changing the product; I ran out of time budget (2400 s).

Screenshots: the walk saved shots/R9_progress_desktop.png and shots/R9_progress_laptop.png under /Workspace/Users/amr.ali@databricks.com/walks/c86r9c_20261215T203110Z/shots.

Cleanup (D-33) NOT done, because R9 is not done and the App is needed for the next walk: App inspire-c86-fix585r9, its install folder, schema c78_walkdev.dev_c86 and its grant, schema amrali_cat.c86_fix585r9_tmp remain. Nothing else created (walk folders under /Workspace/Users/amr.ali@databricks.com/walks/c86r9c_*).
Lines: +14 src walk, 0 tests.

BLOCKED R9 progress text not shown; harness fixed, product cause not yet found (branch fix/c86_fix585r9c 61e936c45)
