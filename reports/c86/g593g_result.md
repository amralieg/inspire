# g593g result (REQ-593g)

Code audit on origin/dev 032ed6416: no code change needed (lines added/removed src 0/0, tests 0/0).
- REQ-593g is already on dev: PPTX one slide per use case with the use case id in the title (agentPptx.js, 35c75be31, 6a74fe6bb, 0119eba25) and PDF one card page per use case (agentPdf.js cardPage). The related projection fix 8661905cd (REQ-593g-2) is an ancestor of dev.
- Prior live walk (c104w95r12, commit f5c3c4f4c on dev, App on build 8661905cd, my-gcp, run 133486516930142): 42 rows PASS at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx; PPTX title "AI012UC003 . Identify Dormant Customer Cohorts", PDF page 9 of 16 per use case.
- agentPdf.js changed on dev after that walk (REQ-806, 439d097d6, 55ade6a5f), so a fresh walk on current dev is under way.
- Tests on origin/dev 032ed6416: c34Req593f, c34Req593fPptx, c33PdfFit: 52 pass, 0 fail.

Re-walk: dry-run build v1.6.2-rc.8 of 032ed6416 and install on scratch App inspire-c98-g593g (my-gcp) started.
D-33 pending: App inspire-c98-g593g, workspace folder c98g593g.

REQ-593g FIXED-ON-DEV 032ed6416 live re-walk pending (install in progress)
WAITING install-build my-gcp read ~/c98w/g593g/it/run.log; when INSTALL_DONE, submit journey start walk then docs walk
