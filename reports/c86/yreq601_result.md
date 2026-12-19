# yreq601 result (REQ-601)
REQ-601 PASS scratch/c98_yreq601 327664c63 origin/dev already satisfies the row: Out list with bring-back-In plus Select all/Deselect all landed in 7a60eef90 (tests 79968c4e8, c47I43Untested). Shape later superseded by REQ-637 (side-by-side Included/Excluded lists, 16b4a2db9, merged f740f7a58); ledger line 1023 says REQ-637 supersedes the single In/Out toggle list of REQ-601. No code change needed.
Live proof (existing, not re-run): walk run 698170147087958 on my-gcp, App inspire-c98-c104w51, build rc.8, 1440x900 and 1280x800: Included and Excluded lists, Select all 2 then Deselect all 0, a node moved Out and back In, 0 console errors, 0 4xx/5xx (reports/c86/c104w51r8_result.md, commit 35ce16eab). Prior builder q601 reached the same conclusion (DONE 16761ccf3).
No fresh install or walk: nothing created, so nothing to delete (D-33). Not worked on: re-walk on current dev head; REQ-602 and REQ-591 (FAIL/unproven in the c104w51 walk, separate rows).
Lines added/removed: src 0/0, tests 0/0.
DONE 665950c12
