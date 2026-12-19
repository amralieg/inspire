# q601 result (REQ-601)
REQ-601 PASS 9510676c2 origin/dev already satisfies the row: Out list with bring-back-In plus Select all/Deselect all landed in 7a60eef90 (tests 79968c4e8), later superseded in shape by REQ-637 (Included/Excluded side-by-side lists, 16b4a2db9, merged f740f7a58). No code change needed.
Live proof (existing, not re-run): walk run 698170147087958 on my-gcp, App inspire-c98-c104w51, build rc.8, 1440x900 and 1280x800: Included and Excluded lists, Select all 2 then Deselect all 0, a node moved Out and back In, 0 console errors, 0 4xx/5xx (reports/c86/c104w51r8_result.md, commit 35ce16eab). Not re-walked on the current dev head (9510676c2): no new App installed, so nothing to delete (D-33).
Not worked on: a fresh install and walk of the current head; the other rows of the c104w51 walk (REQ-602 FAIL there).
DONE 6d11296ad
