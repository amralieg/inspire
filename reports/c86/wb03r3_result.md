# wb03r3 result (continues wb03r2; live-walk proof, 6 open rows)
Build: dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb03 on my-gcp (installer run id below once it ends).
Builder results read for all six rows (origin/scratch/c98_<builder>): REQ-071 is a CI leak step, REQ-0841/0850/0885/1018 are coordinator relays or directives with no product behaviour, REQ-1102 is the 403-versus-409 table refusal (walkable).
wb03r1: wb03's install never produced an App (inspire-c98-wb03 did not exist on my-gcp); rebuilt dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94 and resubmitted the installer, run 98586465347559 on my-gcp (scratch App inspire-c98-wb03).
REQ-071 REQ-0841 REQ-0850 REQ-0885 REQ-1018: not yet walked, no product behaviour to walk (CI leak step / coordinator relays); to be recorded from the builder results on the final pass.
REQ-1102: builder xreq1102 closed it as DUPLICATE of REQ-1107 (nonexistent table gives 409 by design); walk879 --route profile --unreadable needs an existing table the person cannot read; not yet walked.
wb03r2: run 98586465347559 (my-gcp) FAILED at step_create_app_and_find_sp: "Failed to create app inspire-c98-wb03. Workspace 8259555029405006 has reached the maximum limit of 100 apps." Infrastructure (workspace app quota), not a product failure. Resubmitted once on my-uae (80 of 100 apps used), scratch App inspire-c98-wb03r2, catalog amrali_semunity, same dry-run build v1.6.2-rc.9 of dev d3e8b1a94.
wb03r3: continued from WAITING 599783187381671 (my-uae)
wb03r3: installer run 599783187381671 (my-uae) SUCCESS; App inspire-c98-wb03r2 RUNNING, no job of its service principal active; fixture table readable only by the App SP; walk run 1035409471701869 (my-uae, walk879 --route profile --unreadable) SUCCESS.
REQ-1102 PASS build v1.6.2-rc.9 of dev d3e8b1a94, App inspire-c98-wb03r2 (my-uae), POST /api/grouping/profile via page at 1440x900 and 1280x800 returned 403 "You can't read 1 source table; ask the owner for SELECT."; 0 console errors, 0 page errors, only the expected 403; shots reports/c86/wb03r3_shots/REQ-0879_desktop.png and REQ-0879_laptop.png (walk row id REQ-0879, the 403 table-refusal behaviour). Served asset hash not independently compared (walk SP token not available outside the job).
REQ-071 PASS-N/A not walkable: CI leak-scan step, fixed 53190cfaf (6 ledger rows scrubbed, ledger test fails before/passes after) per builder q071; no App behaviour.
REQ-0841 PASS-N/A not walkable: DUPLICATE of REQ-1410 (scheduling note), walked on dev 17301a1fa; builder result e13bab823.
REQ-0850 PASS-N/A not walkable: Governor dispatch instruction, duplicate, its blocker REQ-0851 done on dev; builder result a791538cc.
REQ-0885 PASS-N/A not walkable: one-time coordinator order; builder result 18a796c1d.
REQ-1018 PASS-N/A not walkable: coordinator process deadline directive; builder result 3ccfe2a08.
D-33 cleanup: deleted App inspire-c98-wb03r2 (deletion issued, status UNAVAILABLE at last read), schema amrali_semunity.c98_wb03r3_fx (dropped), workspace folders c98wb03r3walks and c98wb03r2. No jobs/alerts/dashboards/Genie spaces created. Not deleted: the installer's own catalog objects, if any, were not located (install schema unknown on this Arclet).
DONE 8d3610496
