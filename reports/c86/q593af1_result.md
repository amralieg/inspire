REQ-593a FIXED scratch/c98_q593af1 357905845 already on origin/dev 357905845: e21f599ea (unreadable table never Accessible or tickable, names who to ask for SELECT), 5c8261d21 (line wraps at 1280), 68d8901df (frontend rebuild); same conclusion as q593ag7r2 (b27a6ed39). No new code, no duplicate row.
REQ-593a local PASS: node --test req593aAllowedReasons.test.js req593a_identity.test.js on origin/dev 357905845: 8 tests, 8 pass, 0 fail (incl. must-fail cases).
REQ-593a NOT-WALKABLE: live walk needs a second non-owner identity (REQ-AUD-16); proof is the passing tests plus GitHub CI run 50438524472 (backend node suite, every REQ-593a test passes) cited by q593ag7r2. No serverless run submitted (REQ-1471 hold). Nothing created, nothing to delete (D-33).
Not worked on: ledger row status change (coordinator), personReads.test.js:165 wording conflict (issue raised by q593ag7r2).
DONE ed10408ac
