REQ-288 PASS scratch/c98_q288g7 b27a6ed39 (origin/dev): already fixed by 5a1aa683a (fail-first f41871ba3, ancestor of origin/dev); row Unmerge (data-unmerge), drawer Unmerge (data-group-unmerge) and Recent changes batch undo are in app/agent/agent/app_shell/web/src/KindParts.jsx; entityMatching + rc2_work_drawer_undo + rc2_write_gate 18/18 pass locally on b27a6ed39 (0 fail).
Serverless proof: the shell suite is refused on serverless by design (REQ-1471, needs npm ci): my-adp run 1091155614308444 FAILED with "REFUSED suite shell is GitHub-CI-only"; the GitHub CI job of this commit is the proof for these files.
NOT-WALKABLE: row/drawer/batch Unmerge exist only in the generated entity-matching MVP shell; a fresh install has no discovery session or Build MVP result tables (proved by q288r1, installer run 436517723796516 on my-aws). No walk done (REQ-AUD-16: walk is the last step on the final build).
D-33: created no App, job, alert, dashboard or Genie space; nothing to delete.
Not worked on: live walk, any code change (none needed).
DONE a0665fedd
