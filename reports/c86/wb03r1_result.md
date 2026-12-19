# wb03r1 result (continues wb03; live-walk proof, 6 open rows)
Build: dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb03 on my-gcp (installer run id below once it ends).
Builder results read for all six rows (origin/scratch/c98_<builder>): REQ-071 is a CI leak step, REQ-0841/0850/0885/1018 are coordinator relays or directives with no product behaviour, REQ-1102 is the 403-versus-409 table refusal (walkable).
wb03r1: wb03's install never produced an App (inspire-c98-wb03 did not exist on my-gcp); rebuilt dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94 and resubmitted the installer, run 98586465347559 on my-gcp (scratch App inspire-c98-wb03).
REQ-071 REQ-0841 REQ-0850 REQ-0885 REQ-1018: not yet walked, no product behaviour to walk (CI leak step / coordinator relays); to be recorded from the builder results on the final pass.
REQ-1102: builder xreq1102 closed it as DUPLICATE of REQ-1107 (nonexistent table gives 409 by design); walk879 --route profile --unreadable needs an existing table the person cannot read; not yet walked.
WAITING 98586465347559 my-gcp read it/install.log and work/installer_out.txt on the installer result; if SUCCESS, get the App URL, confirm no job of its service principal is running, then walk REQ-1102 with submit_walk.py (walk879 --route profile --unreadable) at 1440x900 and 1280x800
