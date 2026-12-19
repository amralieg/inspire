# h506 (REQ-506, High feature)

Branch scratch/c98_h506 from origin/dev 85941850f. No code change: 0 lines added, 0 removed (src, tests).

Step 1: the ledger row (app/docs/requirements/ledger.md, REQ-506) is an umbrella redesign ask whose live acceptance check is "Amr picks a design from wireframes/req506_*.html". Closing check: git ls-tree -r --name-only origin/dev | grep -i req506 returns 0 files, so no wireframe file exists to pick from, and no agent can make Amr's pick. The ask's parts landed as separate rows on dev (git log origin/dev --grep REQ-506 lists 88 commits: Genie behind a Screen/Genie switch, tour cap, phone header avatar, build line in the Genie panel; the newest are a9c55825f and 7dea12fe8, REQ-092 PASS). Those rows are walked under their own ids (REQ-092, REQ-543, REQ-110, REQ-111, REQ-168), not under REQ-506.
Step 2 skipped: there is no failing behaviour with a root cause to fix under this id, so there is nothing to write a fail-first test for.
Step 3: not walked. The previous briefs wb24r2, wb24r3 and wb24r4 each recorded REQ-506 BLOCKED for the same reason (needs a built MVP App and Amr's wireframe pick). Creating an App and running Discover and Build MVP to walk an unpickable design would give no PASS/FAIL against this row. No App, job, folder or Genie space was created, so D-33 cleanup lists nothing.

REQ-506 NOT-WALKABLE scratch/c98_h506 85941850f umbrella row: acceptance is Amr's wireframe pick (0 req506 wireframe files on dev); parts walked under REQ-092, REQ-543, REQ-110, REQ-111, REQ-168. Row stays OPEN until Amr picks a wireframe; recommend the coordinator split or retitle it as "Amr wireframe pick" (D-n for the coordinator to record).
DONE 62d1be18d
