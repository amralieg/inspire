# g593gr2 result (REQ-593g)

Code audit on origin/dev 032ed6416: no code change needed (lines added/removed src 0/0, tests 0/0).
- REQ-593g is already on dev: PPTX one slide per use case with the use case id in the title (agentPptx.js, 35c75be31, 6a74fe6bb, 0119eba25) and PDF one card page per use case (agentPdf.js cardPage). The related projection fix 8661905cd (REQ-593g-2) is an ancestor of dev.
- Prior live walk (c104w95r12, commit f5c3c4f4c on dev, App on build 8661905cd, my-gcp, run 133486516930142): 42 rows PASS at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx; PPTX title "AI012UC003 . Identify Dormant Customer Cohorts", PDF page 9 of 16 per use case.
- agentPdf.js changed on dev after that walk (REQ-806, 439d097d6, 55ade6a5f), so a fresh walk on current dev is under way.
- Tests on origin/dev 032ed6416: c34Req593f, c34Req593fPptx, c33PdfFit: 52 pass, 0 fail.

Re-walk: dry-run build v1.6.2-rc.8 of 032ed6416 and install on scratch App inspire-c98-g593g (my-gcp) started.
D-33 pending: App inspire-c98-g593g, workspace folder c98g593g.

REQ-593g FIXED-ON-DEV 032ed6416 live re-walk pending (install in progress)

g593gr1 (13:12Z): merged origin/dev cbd61fded; built dry-run v1.6.2-rc.9 (assets rebuilt from this commit); installing on scratch App inspire-c98-g593g (my-gcp, folder c98g593g) via drive_install.py, log ~/c98w/g593gr1/it/install.log on inspire-w11.
Local frontend tests not runnable here (no node_modules); g593g recorded 52 pass on dev 032ed6416.
D-33 pending: App inspire-c98-g593g, workspace folder c98g593g, scratch schema in catalog c98_wk8_inst.
Installer run 383210727325401 submitted 13:11:58Z on my-gcp.

g593gr2 (13:20Z): run 383210727325401 (my-gcp) FAILED: infrastructure. step_create_app_and_find_sp: "Workspace 8259555029405006 has reached the maximum limit of 100 apps." No product fault. Resubmitting once on my-aws (scratch App inspire-c98-g593g, folder c98g593gr2, catalog amr_ali_cat_02), dry-run build v1.6.2-rc.9 of this branch.
D-33 pending: App inspire-c98-g593g (my-aws), workspace folder c98g593gr2, scratch schema in amr_ali_cat_02. my-gcp: nothing was created (App create refused).
REQ-593g FIXED-ON-DEV 032ed6416 live re-walk pending (install in progress on my-aws)
Installer run 522253122789270 submitted 13:19:49Z on my-aws (build v1.6.2-rc.9 of 5455536). The my-gcp attempt created nothing.

g593gr3 (13:37Z): installer run 522253122789270 SUCCESS (my-aws). App inspire-c98-g593g RUNNING; served assets index-DCl4bUAC.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css; index-DCl4bUAC.js is in the dry-run build v1.6.2-rc.9 dist (hash matches build).
J-START PASS journey start walk run 932896523529410 (my-aws, 1440x900): 13 rows PASS (J01, J02, W01-W09, REQ-603, M01), 0 console errors, 0 4xx/5xx, one screenshot per row in workspace folder /Users/amr.ali@databricks.com/c98g593gr2/g593gr3_20261219T132923Z/shots; clicks: wizard home to Discover launch on 3 sample tables. Session 1797687136816975296, discovery run 970511416478407 launched 13:32:55Z.
1280x800 pass of the start walk and the docs walk are still to do (docs walk needs the finished discovery).
D-33 pending: App inspire-c98-g593g (my-aws), workspace folder c98g593gr2, scratch schema in amr_ali_cat_02, discovery run output.

g593gr4 (13:48Z): discovery run 970511416478407 SUCCESS (my-aws). Run business folder: /Workspace/Users/24987b09-1027-4afe-8aef-1f6c66d07383/inspire_output/live_walk/plan_1797687136816975296-customer-customer-network-customer-geography. Docs walk (1440x900) submitted: run 757082963437721, results /Workspace/Users/amr.ali@databricks.com/c98g593gr2/g593gr4docs_20261219T134726Z.
D-33 pending: App inspire-c98-g593g (my-aws), workspace folder c98g593gr2, scratch schema in amr_ali_cat_02, discovery output folder above.

g593gr5 (14:15Z): docs walk run 757082963437721 (my-aws, App inspire-c98-g593g, build v1.6.2-rc.9 of 5455536) TERMINATED SUCCESS; results.json read: 41 rows, 0 console errors, 0 page errors, 0 4xx/5xx, no failed requests, every download PASS. The walk covered desktop 1440x900 and laptop 1280x800 (M01_docs, M0201-M0204, light and dark) plus phone, so no separate --vp laptop resubmit was needed. One screenshot per row in the walk's shots folder (deleted with the folder under D-33).
REQ-593g PASS PPTX one slide per use case: downloaded Live_walk_deck.pptx (7 use cases): slides 9-15 are one slide per use case, titles AI007UC001..AI007UC007; single-use-case deck AI007UC007_en.pptx has exactly 1 use-case slide (slide 9, AI007UC007 Reduce Customer Node Tenure Gaps). 1440x900 and 1280x800 walk rows PASS, run 757082963437721.
REQ-593g PASS PDF one page per use case: Live_walk_catalog.pdf (22 pages): pages 9-15 each name exactly one use case AI007UC001..007; single-use-case catalog PDF (16 pages) has one card page (page 9) for AI007UC007. 1440x900 and 1280x800 walk rows PASS, run 757082963437721.
Earlier: J-START PASS run 932896523529410 (1440x900), served asset index-DCl4bUAC.js matches build.
No code change on this branch (lines added/removed src 0/0, tests 0/0); REQ-593g already on dev at 032ed6416.
D-33 done: deleted App inspire-c98-g593g (my-aws, state DELETING), workspace folder /Users/amr.ali@databricks.com/c98g593gr2 (walk results, installer files), discovery output folder plan_1797687136816975296-customer-customer-network-customer-geography. No scratch schema of mine exists in amr_ali_cat_02 (the installer created none; _inspire_live_walk_ai007uc001 is from 18 Dec, not mine, left). my-gcp: nothing created.
DONE 0850e7ecb
