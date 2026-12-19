# g589 REQ-589 (umbrella: REQ-587 UI W1-W8, Runs page, Match)
Step 1: origin/dev already satisfies the row. Earlier proof: c104w11r4 (build of origin/dev c0272a6931ab) REQ-589 PASS, merged into dev. No code change needed; branch carries only this report.
Step 3 live proof on current dev 8233d896f: dry-run v1.6.2-rc.1 (leak scan 0 hits, nothing published), scratch App inspire-c98-g589 on my-gcp, installer run 283358960888877 TERMINATED SUCCESS.
Walk walk577 (S01-S05: Start New Discovery button, runs list with demo run row, wizard opens, path choices Discover/Match, Data step find/choose): desktop 1440x900 run 1094112892716276 SUCCESS, laptop 1280x800 run 527191365460161 SUCCESS. Rows all PASS at both viewports, console 0, page errors 0, 4xx/5xx 0. Shots in reports/c86/g589_shots/ (desktop_S01..S05, laptop_S01..S05).
Not verified: served asset hash vs build (walk577 does not record it; the build's dist is index-DCl4bUAC.js / index-BHxzpTyg.css).
D-33: App inspire-c98-g589 deleted on my-gcp. Walk runs were one-time submit runs, no job objects created. Catalog c98_wk8_inst pre-existed.
REQ-589 PASS 8233d896f live walk of origin/dev, both viewports, no fix needed
DONE 8233d896f
