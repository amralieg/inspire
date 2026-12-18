REQ-257 step 1: origin/dev ac2deaef7dab0da924ab06af170535aac0c3607f already satisfies every sub-ask of the row; no code change needed (nothing to fix-first-test).
- Row Unmerge and drawer Unmerge: REQ-288 (cr288), tests entityMatching.test.mjs, unmergeUndo.test.mjs, rc2_work_drawer_undo.test.mjs (agent/agent/app_shell/web/test).
- Per-row Done -> Reopen (row and drawer): REQ-289, workReopen.test.mjs, c47_i46_reopen.test.mjs.
- Per-record owner clear: Unassign on row and drawer, workReopen.test.mjs.
- "Data refreshed" and "App published" shown together: src/freshness.js (REQ-257 D9), workReopen.test.mjs, ops.test.mjs.
- List refresh after merge/unmerge: useActs calls onActed at once after the write (src/Work.jsx lines 49 and 69); impact.test.mjs "closes ... at once without a reload". The 15 s in UNDO_MS is the undo toast window, not a refresh delay.
REQ-257 LIVE-BUILD scratch build v1.6.2-rc.9 from ac2deaef7dab0da924ab06af170535aac0c3607f (dry-run release, leak scan 0 hits), catalog inspire_01 on my-uae, installer run 576169654825279 submitted 12:23:51Z; App inspire-c98-q257 not yet walked.
WAITING 576169654825279 my-uae when the installer run ends SUCCESS, confirm App inspire-c98-q257 is RUNNING, walk Work/Merge tab at 1440x900 and 1280x800 (row Unmerge, drawer Unmerge, Reopen, Unassign, Data refreshed + App published line, list refresh after merge/unmerge; 0 console errors, no 4xx/5xx, one screenshot per viewport), then delete the App, installer job and schema c98q257 stuff (D-33) and write DONE
