# fix806d (C70-DOCSINFO-REQ806, REQ-806)
Branch fix/c86_fix806d (same commit on scratch/c86_fix806d). Lines (src, excluding dist): +82 -67; tests: +8 -0 (one new case in c28Infog.test.mjs; no decided test changed).

Finding: db6c9f867 is already an ancestor of origin/dev, so there was nothing to merge. On dev, locally, both REQ-806 tests pass (paint 0.5 s, PDF 4.9-5.8 s); CI (372799155723349) showed the first row at 3442 ms (limit 3000) and the PDF at 15185 ms (limit 20000, passing but thin). So the cause is load: work done at first paint that Review does not need.

Root cause and fix (Review first paint, product code only):
1. infographicApi built 24 sample thumbnails as the module loaded (INFOGRAPHIC_STYLES): now drawn on first read, once.
2. ResultsPage imported the whole document generator (agentPdf, pdfLayout, generateDocs, every infographic design): GenerateDocsDialog, GenerateDocsPanel, DocsRunProgress and infographicFile now load when used; the strategy-document hook moved to strategyDocRun.js (no heavy imports), strategyDoc.js re-exports it and keeps the build.
3. execParas (buildDocModel over all use cases) computed only while the Overview tab shows.
Closing check: static import graph from ResultsPage.jsx no longer reaches agentPdf.js, generateDocs.js or designs/infographic.js.

Timings (600 use cases, local, 6x CPU throttle plus reload to mimic CI; CPU-busy time from the profiler, 3 runs each):
- Review first row: base 2586-2745 ms wall, 5025-5387 ms busy -> fix 2327-2589 ms wall (one 3115 outlier at load 17), 3560-4465 ms busy (about -30% CPU).
- PDF of 600: base 4892-5114 ms; unchanged by this fix (PDF code not touched; a canvas width cache gave -8% but changed output bytes, so it was reverted).

Rows:
- REQ806-paint PASS-local: w63Scale600 passes (3/3 files incl. w86Pdf600 and c25Scale600 passed after the change, W86 5901 ms); CI proof pending, the coordinator runs it.
- REQ806-pdf UNCHANGED: passes locally and on dev CI (15.2 s of 20 s); no PDF change made. Margin in CI stays thin.
- B2 (fx114 dialog UI group, "Esc while making hides the dialog") FAILED once in a 3-file run (34 s) after the dialog became lazy; re-run alone timed out at 10 min, so NOT verified whether it is caused by the lazy dialog or load. Treat as a risk: if it fails on CI, revert the lazy GenerateDocsDialog in ResultsPage.jsx.
- Unit tests run and passing: c28Infog, c29Infog3p2, c28Dialog, c27PdfSize, rc5_stratDoc, c25AgentPdf, req525_docsBackground, gr4RunDownload, c32Doc1Infog, c38d02Counts, qualityBarSentence, runStepBar, req646UcIcon, gi6Brand, c38d02Demo, noCompanyNames.
- Regeneration: frontend build ok; bundle-agent-notebook leaves no notebook diff, cmp equal, 5896057 bytes (< 6,000,000). The embed script (embed.py write) was not found in this checkout, so the embedded app shell was NOT regenerated: the coordinator must run it.
- Not done: no live walk (scratch App), no Databricks resources created.

WAITING B2-verification (coordinator: run fx114GenerateDocsWizard.ui.test.mjs on serverless and the embed write)
