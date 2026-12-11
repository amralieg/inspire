# vb15i: re-verify REQ-560 561 563 564 571 574 at c2a812809897

Method: every test file naming the REQ id (git grep at base), run on a worktree of base with `npm ci` deps. Backend: 9 files, 45/45 pass (reports/vb15i_back.txt). Frontend unit: 32 files, per-file runs (reports/vb15i_perfile.txt) 31 files pass, 0 fail; c29PageFill2 (2 tests) needs soffice+poppler, absent locally, and soffice SIGSEGVs (status 139) on the CI image (reports/vb15i_ci.txt, run 342484466662090) = ENV, not a product finding. No product code changed (src 0). Live walk (installed build) is SKIPPED-LIVE for all six: a text/unit pass is not a walk.

| id | verdict | evidence | test added |
|---|---|---|---|
| REQ-560 | DONE | backend c25DemoFresh/Reads/Record/Replay + c33BuildNoteScrub/DocLeak/FeedKey pass (values, documents, MVP App, build stamp, leak scan); c28Vibe 6 pass. Live "looks like real" SKIPPED-LIVE | none (covered) |
| REQ-561 | DONE | c25AgentPdf 9, c25AgentPptx 13, c25DocPanel 6, c26DocPanel2 3, c27BusinessOnly 5, c32Doc1Infog 6, c34InfogSpread 11 pass (business-only side-panel content, no tables). SKIPPED-LIVE walk | none |
| REQ-563 | DONE | c26DocBeauty 20, c27Infog 4, c28Polish 6, c33PdfFit 20, c44PdfCat 3, c47Req666PdfVector 1, req526_designModel 5 pass. "show me before ship" part is process (REQ-AUD-11), SKIPPED-LIVE | none |
| REQ-564 | DONE | c27xPdf 5, c27xDocx 7, c27xInfo 4, c28Follow 4 pass (short exec summary, no domains list, colourful per-use-case charts) | none |
| REQ-571 | DONE | backend c28InfogRoute pass; c28Infog 10, c28Infog2 4, c28Docs2 4, c28Dialog 20, c29Infog3p2 10 pass; dialog landscape/portrait + per-orientation style thumbnails at GenerateDocsPages.jsx:156,168 | c28Dialog.test.mjs: REQ-571 dialog pin |
| REQ-574 | DONE (infographic part); Word page-fill pin unproven | c29Infog3 3, 3p2 10, 4 5, 4Holdout 5, 6 5, 6List 5, c30Infog7 6, c30Infog8 3 pass (icons, process diagrams, no overlap, no cut text). c29PageFill2 (Word empty page space) cannot run: soffice SIGSEGV on CI, missing locally | none |
