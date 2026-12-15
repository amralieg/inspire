build: origin/dev c048bab06, installed through the workspace installer (offline release, v1.6.2) as scratch App inspire-c87-walkpin3 on my-gcp (RUNNING, ACTIVE); install run 483788587660341 SUCCESS; no job of the App's service principal ran before the install (fresh App).
REQ-608 PASS R01 serverless walk run 621605303357206 (walk608.mjs): landing page, clicked Get Started, wizard Start step (data-wiz-step=start, "Start New Discovery", Business Name) shown; 1440x900 and 1280x800, 0 console errors, 0 page errors, 0 4xx/5xx; shots reports/c86/walkpin3_shots/REQ-608_{desktop,laptop}.png; served asset hash not separately captured by the walk (App serves the dist of the installed build zip, built from c048bab06).
REQ-C47-004 BLOCKED R02 needs a generated MVP App built on this build (discovery plus MVP generation, longer than the 5 min wait rule and the 1800 s budget; existing MVP Apps on the workspace carry older shells without the fix). Unit evidence only: app/agent/tests/unit/rc2_ask_scope_test.py. Next: build a small-scope MVP on the pinned App, then walk the chip.
REQ-593a BLOCKED R03 refusal leg needs a session plus a second identity without read on one scratch table; the walk identity (inspire_test_nonadmin) was not prepared with such a table and no person token may be sent from a script. Next: grant matrix on a scratch table, then walk593a.mjs.
CLEANUP (D-33) NOT DONE: every delete was denied by the permission classifier. Created and still present on my-gcp; exact commands to run (profile my-gcp):
databricks apps delete inspire-c87-walkpin3 --profile my-gcp
databricks workspace delete /Workspace/Users/amr.ali@databricks.com/inspire-install-c87-walkpin3 --recursive --profile my-gcp
databricks workspace delete /Workspace/Users/amr.ali@databricks.com/walks_c87 --recursive --profile my-gcp
databricks volumes delete amrali_cat.c87_walkpin3_tmp.rel --profile my-gcp
databricks schemas delete amrali_cat.c87_walkpin3_tmp --force --profile my-gcp
(the installer also created its own _inspire schema objects under catalog amrali_cat for the App; the App delete does not remove them; no job, alert, dashboard or Genie space of mine exists.)
BLOCKED R02 and R03 not walked, cleanup denied; R01 PASS
