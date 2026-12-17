# wk7 result (origin/dev e098fb28f, branch scratch/c98_wk7)
Setup: local release v1.6.2 built from dev (release.py build + verify: 0 failures), imported to a workspace folder on my-gcp (assets tar copied via a scratch volume because of the 50 MB import limit), installer submitted as serverless run 968625271104320 (scratch App inspire-c98-wk7, install schema in an existing catalog). The App did not exist before the install, so no job of its service principal was running.
REQ-827 BLOCKED not walked yet: waiting for the install run
Created (D-33, delete before DONE): App inspire-c98-wk7; schema c98_wk7_inst and schema c98_wk7_stage (with volume stage) in an existing catalog; workspace folders inspire-install-c98-wk7 and c98-wk7-walks; any dbx_inspire_ai_* job the walk creates.
WAITING 968625271104320 when TERMINATED SUCCESS: confirm wizard skipped via defaults endpoint, walk REQ-827 at 1440x900 and 1280x800, then D-33 cleanup
