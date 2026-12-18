REQ-593a FIXED scratch/c98_q593a 92c9a45ed already on origin/dev: e21f599ea (unreadable table never Accessible or tickable, names who to ask for SELECT), 5c8261d21 (line wraps at 1280), 68d8901df (frontend rebuild), merged in 13eaa77b0. No new code needed; no duplicate row.
REQ-593a unit PASS local node --test req593aAllowedReasons.test.js req593a_identity.test.js on origin/dev 92c9a45ed: 8 tests, 8 pass, 0 fail (every App-token use carries a named reason; person reads pinned; must-fail cases caught).
REQ-593a live walk NOT-RUN: walk593a.mjs needs a second non-owner identity (WALK_TOKEN, none on this Arclet) plus a discovery run id (--session) on an installed scratch App; I did not install or walk. Nothing was created, so nothing to delete (D-33).
DONE 92c9a45ed
