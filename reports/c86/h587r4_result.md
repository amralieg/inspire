# h587r3 result (continues h587r1) (REQ-587)

Base: origin/dev c873f7c8a. Earlier attempts read: wb25r2 (newest, WAITING), wb25r1, wb25. Code changes: 0 lines added/removed (src, tests); origin/dev already carries the REQ-587 wizard work (git log origin/dev --grep REQ-587; e.g. a25e3d0d9, c24391c90, 3b055444d).
Step 1: wizard part is on dev. Live evidence from the inherited scratch App inspire-c98-wb25 (my-uae, build v1.6.2-rc.8 of d3e8b1a94): wizard W01-W09 at 1440x900 PASS (run 810538258116186) and 1280x800 PASS (run 1032192328735044), 0 console errors, 0 4xx/5xx. Not yet proven: Runs page and Match run (review walks below).
Inherited runs on my-uae at 10:44Z: review desktop 673378637543260 RUNNING 84 min, review laptop 863331795041971 RUNNING 83 min (walk task has no result files yet), docs 539633671476572 SUCCESS (REQ-549/559, not mine), franchises 764227412222177 FAILED (REQ-558, not mine).
D-33 list (nothing deleted yet, the review walks still use them): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of sessions 1797670164564111824, 1797670506845996684, the franchises session.

REQ-587 PARTIAL dev-based d3e8b1a94 wizard PASS 1440x900 + 1280x800 (see above); Runs page + Match run pending runs 673378637543260 and 863331795041971
WAITING 673378637543260 my-uae when runs 673378637543260 and 863331795041971 end: export results.json and shots from /Users/amr.ali@databricks.com/c98wb25/walks/wb25r2rv_20261219T091818Z and ..rvl_20261219T091923Z, write REQ-587 PASS/FAIL (Runs page, Match run) at both viewports, then D-33 cleanup (App, schema, folder, jobs); if a run is still RUNNING past 2h, cancel it and resubmit the review walk on my-uae

h587r1 (continuation): runs 673378637543260 (desktop) and 863331795041971 (laptop) both FAILED at 12:32Z and 12:34Z. Root cause (walk logs, results.json, shot): the walk waited about 95 min on the Monitor ("job=?" every poll), the walk's OAuth bearer token (minted once at job start, 1 h life) expired, the page ended on the workspace login redirect, M02 FAIL, then openReview timed out 60 s waiting for a "Select ..." checkbox (journey.mjs:201). Session 1797670164564111824 was already done and has 15 use cases (8 meet the bar), so the wait was not needed. Walker/infra failure, not a REQ-587 product failure; 0 src lines changed.
Resubmitted once with no --wait, on my-uae (same App, so the installed build is unchanged): desktop run 648279848195403 (results h587r1rv_20261219T123846Z), laptop run 26470579276892 (results h587r1rvl_20261219T124004Z).
REQ-587 PARTIAL wizard PASS (see above); Runs page + Match run pending runs 648279848195403 and 26470579276892
D-33 list (still open, review walks use them): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of the wb25 sessions.
WAITING 648279848195403 my-uae when runs 648279848195403 and 26470579276892 end: export results.json and shots from /Users/amr.ali@databricks.com/c98wb25/walks/h587r1rv_20261219T123846Z and h587r1rvl_20261219T124004Z, write REQ-587 PASS/FAIL (Runs page, Match run) at both viewports, then D-33 cleanup (App, schema, folder, jobs); if a run fails on a login redirect again, the cause is token life, record FAIL with that

## h587r2 (continuation)
Runs 648279848195403 (desktop) and 26470579276892 (laptop) on my-uae both TERMINATED SUCCESS. Exported results.json from h587r1rv_20261219T123846Z and h587r1rvl_20261219T124004Z: rows R01_list, R02_detail, R03_value all PASS, 0 console errors, 0 page errors, 0 4xx/5xx (session 1797670164564111824, 15 use cases, App inspire-c98-wb25). The earlier login-redirect failure did not recur.
Finding: those review walks cover the Review tab and Value only. They do not open the Runs page or a Match run, and both results.json label every row viewport "desktop" (the laptop walk's rows carry no 1280x800 label), so they do not prove REQ-587's Runs page / Match run rows. I submitted the walkers that do: walk633 (Runs page cards, both viewports in one run) and walk579 (Match run Monitor).
R01_list_review PASS build v1.6.2-rc.8 d3e8b1a94, App inspire-c98-wb25, run 648279848195403, shot R01_list_desktop_light.png (not a REQ-587 row, context only)
REQ-587 PARTIAL wizard PASS (inherited, both viewports); Review walks PASS but do not cover Runs page or Match run; Runs page walk run 447651330695627 (walk633, both viewports, results h587r2rp_20261219T124751Z) and Match run walk run 646770299885665 (walk579, results h587r2mr_20261219T124914Z) submitted on my-uae at 12:50Z, pending.
D-33 list (open): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of the wb25 sessions, the Match run job started by walk579 (run id in its log MATCH_RUN).
WAITING 646770299885665 my-uae when runs 447651330695627 and 646770299885665 end: export results.json and shots from /Users/amr.ali@databricks.com/c98wb25/walks/h587r2rp_20261219T124751Z and h587r2mr_20261219T124914Z (workspace export, not export-dir, which is slow), write REQ-587 Runs page PASS/FAIL (both viewports) and Match run PASS/FAIL, then D-33 cleanup (App, schema, folder, jobs, the Match run job)

## h587r3 (continuation)
REQ-633_desktop PASS Runs page cards show status chip and run stats, 1440x900, App inspire-c98-wb25 (build v1.6.2-rc.8 d3e8b1a94, my-uae), run 447651330695627, shot REQ-633_desktop.png, 0 console errors, 0 4xx/5xx
REQ-633_laptop PASS same walk at 1280x800, run 447651330695627, shot REQ-633_laptop.png, 0 console errors, 0 4xx/5xx
REQ-579_desktop FAIL run 646770299885665 (and its first attempt): the Match run started with params {} and failed validation "UC Metadata is required when discovering use cases", so the Monitor showed a Failed card, no [data-match-boxes]. Root cause: walker bug in app/scripts/live_walk/walk579.mjs (the wizard sends 01_uc_metadata, MatchReviewStep.jsx; the walker did not). Product not at fault.
Fix: walk579.mjs sends --scope as 01_uc_metadata; test in app/scripts/live_walk/test/walk579.test.mjs fails on the old walker (1 fail) and passes now (3 pass). Commit on this branch (test: REQ-579 walker sends the data scope).
Resubmitted once on my-uae (infra was fine, walker input fixed): run 710757586865160, results h587r3mr_20261219T130521Z, with --scope of the scratch schema.
REQ-587 PARTIAL wizard PASS, Runs page PASS (both viewports); Match run pending run 710757586865160
D-33 list (open, the Match walk uses them): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of the wb25 sessions, Match run jobs (sessions 1797684876605987791 run 213869558526317 and 1797684676768366820 run 1107688703793275, failed) plus the new one.
WAITING 710757586865160 my-uae when run ends: export results.json and shots from /Users/amr.ali@databricks.com/c98wb25/walks/h587r3mr_20261219T130521Z (workspace export), write REQ-579/Match run PASS/FAIL both viewports, then D-33 cleanup (App, schema, folder, jobs, Match run jobs)

## h587r4 (continuation)
Run 710757586865160 (my-uae) failed: walk579.mjs rc=1 in both viewports, "Monitor shows no [data-match-boxes] for the Match run", 0 console errors, 0 page errors, 0 4xx/5xx. Match run started (start_status 200). Not infrastructure. The page text at failure shows the Monitor 59 s into the run: "Waiting for the first step".
Root cause (product): app/frontend/src/components/match/MatchMonitorBoxes.jsx polled match/result only while state was "running". The route answers state "none" (no inputs) until the agent writes __inspire_match_input, which happens after the run starts, so the first read said "none", polling stopped and the boxes never rendered without a page reload.
Fix: poll while state is "none" too, bounded to 20 polls (5 min) so a non-Match run stops asking. Test: frontend/test/c38d02MatchBox.test.mjs, new REQ-579 case fails on the old component (1 fail) and passes now (6 pass). Closing grep: the same "running"-only pattern also exists in MatchResultsPanel.jsx:74 (Review panel, opened after a run exists; not changed, not the REQ-579 row).
REQ-579_desktop FAIL (before fix) run 710757586865160 build v1.6.2-rc.8 d3e8b1a94, first file MatchMonitorBoxes.jsx; fix needs a new build installed to re-walk
REQ-579_laptop FAIL (before fix) same run

## h587r4 (second session, same branch)
Run 710757586865160 (my-uae, Match run walk, both viewports) FAILED on "Monitor shows no [data-match-boxes]"; no infrastructure error (0 console errors, 0 page errors, 0 4xx/5xx). Read its walk.log, results.json and the SQL tables:
- match/start worked: __inspire_match_input holds the 3 input rows of session 179768586830724433, but __inspire_session holds NO row for it (the agent writes it after it starts; the run was still "getting ready").
- Root cause (product): app/frontend/src/pages/MonitorPage.jsx rendered <MatchMonitorBoxes> only when `session` (GET /api/inspire/session) was set, so a Match run showed no boxes until the agent wrote its session row. REQ-579 asks for the boxes from the start.
- Twin note: another session pushed 35d6348f9 to this branch minutes earlier and blamed "inputs written after the run starts". SQL says otherwise (match/start inserts the inputs before launching; the 3 rows existed, the session row did not), so its polling change is not the cause here; it is kept (bounded 20 polls, tests pass) and both fixes are rebased together. Closing grep for the gate: one MatchMonitorBoxes render site.
- Fix: the gate is `sessionId && !showcase`; the component already renders nothing when match/result says state none. Closing grep: one render site of MatchMonitorBoxes (MonitorPage.jsx).
- Test: app/frontend/test/ui/c98MatchBoxesNoSessionRow.ui.test.mjs (new file; the decided c33 test is untouched). Before the fix: 1 fail (no boxes, TimeoutError); after: 2 pass. c33WizC3MonitorResults.ui.test.mjs: 6 pass. noCompanyNames 11 pass, notebook cmp ok, bundle no diff.
REQ-579_desktop FAIL (before fix) run 710757586865160 my-uae, product cause above, fix on this branch, needs re-walk on an installed build
REQ-579_laptop FAIL (before fix) same run

Both fixes together: 14 pass (c98MatchBoxesNoSessionRow 2, c33WizC3MonitorResults 6, c38d02MatchBox 6); npm run build done, dist regenerated; notebook cmp ok.
Grant made by me: SELECT on schema _inspire of the scratch catalog to the signed-in admin, to read the run's tables.
Not done: no new build installed and no re-walk submitted (a twin session works this branch; two installs on one App would collide). D-33 list still open: App inspire-c98-wb25, schema c98_wb25_src, folder c98wb25, Discover jobs, Match run jobs.
BLOCKED twin session also writes this branch (35d6348f9); fix rebased on it, install and Match re-walk not started: coordinator picks one session to install and walk
