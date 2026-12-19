# wb79 result (live-walk proof for REQ-0846 REQ-0848 REQ-125 REQ-141 REQ-171)
Build: dry-run v1.6.2-rc.9 from origin/dev 484920d7a, scratch App inspire-c98-wb79 on my-uae.
REQ-0846 NOT-WALKABLE 484920d7a - - process instruction ("merge docsinfo once CI passes"), no UI. Proof: git merge-base --is-ancestor d9ec17c5b, a996adc02, 2d911409f origin/dev all true (checked this session).
REQ-0848 NOT-WALKABLE 484920d7a - - one-time process directive (dispatch list if dev has 0 commits at 14:45Z). Proof: dev commits 90803f643 (14:34:35Z) and 50ac63dd2 (14:43:33Z) precede the deadline, so it never triggered.
REQ-125 PENDING 484920d7a - - walk after install
REQ-141 PENDING 484920d7a - - walk after install
REQ-171 PENDING 484920d7a - - walk after install
WAITING 391223251083158 my-uae when SUCCESS: grant the App SP on a fixture schema, run journey.mjs --phase start (submit_walk.py --base /Workspace/..., use '--'), then REQ-125 (Row Groups), REQ-141 (money rule editor), REQ-171 (row filter column in Excel and use case page) at 1440x900 and 1280x800; then D-33 delete App inspire-c98-wb79, installer job, folders c98wb79 and walks/wb79_*
