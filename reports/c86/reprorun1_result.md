# reprorun1: Review shows "No review yet" after a successful Discover (C96-MVP-REVIEW-NORUN)

Cause: NOT NAMED. The symptom did not reproduce on origin/dev bdf54958f plus diagnostics (branch scratch/c96_reprorun1, diagnostics commit 5f8f58d58, walk script in the following commit).

Setup: scratch App built from bdf54958f via the release installer on my-gcp (installer runs 123392270074554 failed because App compute was still STARTING after 5 min; resubmit 221500892078956 SUCCESS). One Discover on a small fixture schema: run 884533884102905 SUCCESS, session 1797474006975208951.

Evidence (walk during the run and after SUCCESS, both viewports):
- /api/inspire/sessions returned 46 sessions, the new session first with status done; route log `listed=46 starting=0 final=46`.
- Per-session verdict for the new session: visible=true, launcher == viewer (same principal), scopeRefusals [], no swallowed catch fired.
- Review rendered the run (Completed, Latest Run, avg score 5.4, value calculated 4 of 4); 0 console errors, 0 4xx/5xx.

Why it did not reproduce (hypotheses, unproven): in this setup launcher == viewer, which short-circuits sessionHiddenUncached (server.js ~2795: a non-launcher without a forwarded token gets refused). The earlier failure (walkmvp013) was on a fresh my-aws install: untested paths are viewer != launcher, a fresh/empty inspire database (isMissingTableError -> `{sessions: [], first_run: true}` at the sessions route, ~server.js 4562-4625), and the connection_error catch that returns an empty list. Next step for a follow-up: repeat on a fresh install with a second principal viewing a session another principal launched, using the diagnostics branch (`_diag` in the sessions body names the exact path).

Rows:
C96-MVP-REVIEW-NORUN_desktop(1440x900) PASS review lists and renders the run; build bdf54958f, walk late_20261217T022847Z, run 884533884102905
C96-MVP-REVIEW-NORUN_laptop(1280x800) PASS same walk; noReviewYet false, 46 sessions, no console/network errors
C96-MVP-REVIEW-NORUN_rootcause BLOCKED not reproduced; needs viewer != launcher / fresh-database repro

Fix: none (no confirmed cause). No fix branch.

Cleanup (D-33), all verified gone: App inspire-c96-reprorun1; schema amrali_cat_02.c96_reprorun1 (force); workspace folders inspire-install-c96reprorun1 and walks_c96reprorun1. No jobs, alerts, dashboards or Genie spaces left. Not removed (shared install database, destructive, skipped): session 1797474006975208951 rows in the shared install schema.

BLOCKED not reproduced with launcher==viewer; root cause needs a viewer!=launcher or fresh-database repro
