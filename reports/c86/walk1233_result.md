# walk1233 (REQ-1233, REQ-028 q1): Genie short answer, live walk
R01 BLOCKED install not finished: dev c048bab06 built locally (v1.6.2 app zip + tar with this build's notebook assets), uploaded to a workspace folder on my-aws; installer run 324957734952816 (task cp copies the 358 MB assets tar from a Volume, then task installer creates scratch App inspire-c89-walk1233). Not yet verified: wizard skipped, asset hash = build.
R02 BLOCKED not started (Discover + Genie App + q1 and two more questions, lengths vs contract; needs R01). Contract found in the repo: REQ-028 "3 sample questions answer in 1 sentence + table"; test v294_genie_short_answer_test.py asserts < 300 chars. No REQ-1233 row exists in app/docs/requirements/ledger.md on dev.
R03 BLOCKED not started (viewports 1440x900 and 1280x800, one screenshot per question).
Created, to delete (D-33): App inspire-c89-walk1233; schema amr_ali_cat.c89_walk1233_tmp (volume rel, 358 MB tar); workspace folder /Workspace/Users/<me>/inspire-install-c89-walk1233.
WAITING 324957734952816 on my-aws: when TERMINATED SUCCESS, check the App wizard-skip and asset hash, then run Discover and the Genie questions.
