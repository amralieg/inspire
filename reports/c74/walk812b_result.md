# walk812b result (REQ-812 value map, REQ-UPG-01 provisional value Edit)
Branch scratch/c74_walk812b from origin/scratch/c73_walk812, merged origin/dev. App inspire-w812-c73 on my-adp, walk user inspire_test_nonadmin, session 179726160558289834.
R01 PASS install (carried from c73): release v1.6.2 installed through the workspace installer, serverless run 300163985365327.
R02 PASS setup wizard skipped (carried from c73): walk run 520296883576482.
R03 PASS Discover launched (carried from c73): walk run 528216575728156. Discover job run 1029001000812911 ended TERMINATED SUCCESS after 47 min (this session).
R04 PASS REQ-812 value map on Review/Overview at 1440x900 and 1280x800: region present, 38 UC tags on 38 use cases, leader lines present, hover tip shows score, no page overflow, 0 console errors, 0 4xx/5xx. App inspire-w812-c73 (my-adp), walk run 350192961191033, session 179726160558289834, served assets index-DDyMVSaF.js index-Bfb111OH.css ImplementWizard-DhFHSPka.css, shots reports/c74/walk812b_shots/R04_*.png
R05 FAIL REQ-UPG-01 provisional value Edit not reached at 1440x900 or 1280x800 (0 console errors, 0 4xx/5xx): the walk pressed the row's 'Calculate value at stake' button and 'Calculate now' in the dialog (provisionalCreated true), but the Review header still read 'Value calculated 0 of 38', no row offered Edit value within 30 s, so the Edit dialog, manual save and reload-keeps-edit were NOT exercised. Cause unknown: product defect (Calculate now not saving a provisional value) or the walk not waiting long enough or clicking the wrong control; not diagnosed. Walk runs 350192961191033, 464092463128580, 900850174567241 (my-adp), shots reports/c74/walk812b_shots/R05_*.png

Harness note: journey.mjs --phase review (run 662567188895889) failed R02 and R03 because it looks for a button named 'Calculate value' while rows say '+ Calculate value at stake'; not REQ-812 rows, not fixed here.
Not worked on: root cause of R05, a fail-first test and fix (none written, no product defect proven).
Next step for R05: open the Calculate value dialog by hand-coded walk, log the dialog text after 'Calculate now', and check /api for the saved value; then retry the Edit flow.
Pushed WIP at the time budget; ledger rows REQ-812 PASS (R04), REQ-UPG-01 FAIL (R05 unproven).
BLOCKED R05 provisional value never appeared after Calculate now (cause undiagnosed); R04 PASS
