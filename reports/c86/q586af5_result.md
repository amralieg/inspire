# q586af5 result (REQ-586a)

REQ-586a FIXED-ON-DEV scratch/c98_q586af5 feb9e7a59 origin/dev already satisfies every part of the row; no code change needed. Landed: thin notebooks + inspire_lib (4c02f88a1, 9280e4af5), one value spec schema (e8d6b5572), JS runner calculateValue (183a42139), preview and drivers on it (ab1f37acf, e6d995c97, closing-grep test 6cabcdf06), two-notebook launch routing and tag-preservation guard (fb3d5e596), installer/App publish of the split agent (651764da0, bfc02665b). Earlier builder result: scratch/c98_q586a 1f47cb151.
Evidence on feb9e7a59 (fresh clone, npm install in app/backend and app/frontend): node --test c50LaunchRouting 6 pass 0 fail, c50TagsPreserved 3 pass 0 fail, c49bOneValueEngine 9 pass 0 fail; noCompanyNames 11 pass 0 fail; cmp of agent notebook copies ok; bundle-agent-notebook.mjs leaves no diff.
Note: without node_modules, 3 launch tests fail with "Cannot find module express/react"; that is a missing install, not a code defect.
REQ-586a NOT-WALKABLE feb9e7a59 the row is a refactor (notebook split, one value engine, tag preservation) with no UI acceptance check of its own; the passing tests above are the proof. No App, job or asset created, nothing to delete (D-33).
Not done: ledger row text still says "Not Done"; the coordinator may flip it.

DONE feb9e7a59
