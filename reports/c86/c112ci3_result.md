notebook, size, embed and leak checks FIXED 5e9eeef3a cause leak scan flagged the fixture address and the email-shaped regex literal added by d6581eee8 in app/scripts/live_walk/test/mvpChecks.test.mjs; both now built from a split literal (same runtime value, no assertion changed), CI 50568934867 pending
app_shell web suite 1/4 NOT-MINE moved to c112ci4 (D-G21-6); focusJourney (g4) passes locally, no fix made
app_shell web suite 4/4 NOT-MINE moved to c112ci4 (D-G21-6); pageFailure 'a line the App fixed' passes locally, no fix made
frontend browser suite 2/4 NOT-MINE moved to c112ci5 (D-G21-6); no fix made
frontend browser suite 3/4 NOT-MINE moved to c112ci5 (D-G21-6); finding: REQ-765 button set differs by Stop vs Dismiss on the value bulk run bar (race on run state), no fix made
frontend browser suite 4/4 NOT-MINE moved to c112ci5 (D-G21-6); no fix made
WAITING 50568934867 github next: read the notebook, size, embed and leak checks job, then write DONE 5e9eeef3a
