REQ-593a FIXED scratch/c98_kreq593a 3814bbfd0 already on origin/dev: e21f599ea (unreadable table never Accessible or tickable, names who to ask for SELECT), 5c8261d21 (line wraps at 1280), 68d8901df (frontend rebuild); all three contained in origin/dev. Same conclusion as q593af1 (DONE ed10408ac) and q593ag7r2. No new code, no duplicate row.
REQ-593a local PASS: node --test req593aAllowedReasons.test.js req593a_identity.test.js on origin/dev 3814bbfd0: 8 tests, 8 pass, 0 fail (incl. must-fail cases).
REQ-593a NOT-WALKABLE: live walk needs a second non-owner identity (REQ-AUD-16); proof is the passing tests plus GitHub CI run 50438524472 (backend node suite, cited by q593af1). devp11r5's run 50444896965 is still queued, not relied on. No serverless run submitted (REQ-1471 hold, node suites).
Lines added/removed: src 0/0, tests 0/0. Nothing created, nothing to delete (D-33).
Not worked on: ledger row status change (coordinator), personReads.test.js:165 wording conflict (raised by q593ag7r2).
DONE 3814bbfd0
