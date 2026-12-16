# walk616i result (REQ-616, own tables and Archive), in progress
Build: App inspire-c87-walk616f on my-gcp runs v1.6.2 built from dev c048bab06; dev has since moved 3 commits with no change under app/frontend, app/backend or app_shell, so it is still a current dev build. Not re-installed.
REQ-616-ARCHIVE PASS 1440x900 desktop: walk616_archive, 3 clicks of Archive on #/runs, POST /api/inspire/runplans/archive 200 {"ok":true,"status":"archived"} for every request, 0 console errors, 0 4xx/5xx (run 1028069979241171, shots desktop_A1..A3_after_click).
REQ-616-ARCHIVE 1280x800 laptop: 409 "This run is already archived." shown in the page (run 941267394472685). Cause: the desktop walk ran at the same time on the same App and archived the same rows first, so the 409 is a walk collision, not an App fault; the UI shows the server message. Needs one solo laptop re-run to count PASS.
REQ-616-NOEFFECT: see lines below.
