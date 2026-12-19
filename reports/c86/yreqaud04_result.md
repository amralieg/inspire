# yreqaud04 result (REQ-AUD-04), continues c104w104r7 (wkA2r3/wkA2r4 have no result file on their branches)
REQ-AUD-04 PASS-IN-CODE scratch/c98_yreqaud04 327664c63 origin/dev already satisfies the row: the run check is asked again on entering each Start wizard step after Data (StartWizard.jsx:142,299,362), DataStep.jsx:46 shows one notice with Request access and Leave them out, lib/startWizard.js:107 drops unreadable table picks; the launch check stays the last guard. Built in c58277a7f, 6235f43ca, test 8536a68cc (frontend/test/ui/w71dAud04Late.ui.test.mjs).
Test: node --test w71dAud04Late.ui.test.mjs on this branch, 2/2 pass (unreadable-after-Data shows the note with Leave them out; all readable shows no note). Fail-first: the test was added with the fix (8536a68cc); no code change here.
Live: c104w104r7 walks 372617604354642 (1440x900) and 687164303138598 (1280x800), my-gcp, v1.6.2-rc.9: no-note case PASS, meta.aud04DataNote 0, 0 console errors, 0 4xx/5xx.
REQ-AUD-04 NOT-WALKABLE (note-shown case live): the walker rejects unreadable tables at W03_data (tablesGuard "table not pickable"), so a live walk cannot reach the state where a table turns unreadable mid-flow; the passing UI test is the proof. Not walked again; no new install or run.
Known gap (W74_rows.md PARTIAL): no app-load scan and no check on Match, MVP, Value; the row's "load-time" ask is met at wizard step entry only. Not worked: that extension (needs an Amr decision; ledger says not in RC2 scope).
Code change: none; lines added/removed src 0/0, tests 0/0.
D-33: created no App, job, alert, dashboard or Genie space. Not mine, still owed by c104w104r7: Apps inspire-c98-c104w104r1 and inspire-c98-c104w104r4, fixture schema.
Node suites on GitHub CI for this branch: none submitted (no code change); serverless hold respected.
DONE 327664c63
