# cr1121 result (REQ-1121)

REQ-1121 ALREADY-ON-DEV e21f599ea (CatalogGrid: an unreadable table shows Request Access, is never Accessible or tickable, and names who to ask for SELECT; REQ-593a). origin/dev febd13410.
Cause of the original walk593e failure: walk setup order (the walk identity could still read the table when the run started), not product; later walks revoke before start (REQ-1123, REQ-1164).
Tests on febd13410: frontend/test/r593Access.test.mjs 3 pass 0 fail; frontend/test/ui/r593DataGrid.ui.test.mjs + r593DataWire.ui.test.mjs 22 pass 0 fail; backend/test/noCompanyNames.test.js 11 pass 0 fail.
Fail-first check: with CatalogGrid.jsx restored to e21f599ea^, r593DataGrid.ui.test.mjs is 13 pass 1 fail ("RC6-AUD-02: a listed table the person cannot read shows Request Access and cannot be ticked"); file restored, tree clean.
APP: none (no code change needed, no new test needed, no notebook or UI rebuild).
NOT-WALKED: no live walk run (covered by the REQ-593a DONE-by-live-walk docs commit dbd05b7cc on dev).
Created assets (D-33): none.

DONE 6208cbc05
