# rev1257: Opus review of scratch/c98_q1257 (head 1325c7fc546f) against origin/dev (92c9a45ed)
REQ ids: REQ-1257, REQ-806. Scope: 8 commits, 59 files (+935/-527); src 5 files, tests 3 files (additive only), dist rebuilt, 2 report files.

VERDICT: MERGE (no Critical/High finding; Medium/Low items below are follow-ups, not merge blockers)

## Checks
- Correctness: reviewed pdfLayout.js (many()/mount()/read() split, 16-page passes, width cache, 3-read border skip, per-element text style cache), agentPdf.js (layoutPasses, linesOf word cache, distinct-char winAnsi check, raster links subset), ucCharts.js (32 px grid cost), valueMapTags.js (48 px boxGrid), ResultsPage.jsx (doc model only on Overview). No correctness bug found: grid cells cover each box expanded by the hit/near slack (+2 / +1) so every counted overlap shares a cell, items are deduped per candidate (stamp), early exit keeps the same pick; strict-overlap hit in valueMapTags needs no margin; CSS sheet change flushes the held pass before swapping; no page CSS selects on body or wrapper position; execParas has one consumer, inside view === 'overview' (ResultsPage.jsx:2425/2475).
- Decided tests: none edited, weakened or deleted (git diff --numstat: c66Wave812Labels.test.mjs +47/-0; w86Pdf600.ui.test.mjs +44/-0 new; pdfLayoutW86Reference.js +218/-0 new).
- Reference layout (test/ui/pdfLayoutW86Reference.js) is byte-identical to dev's pdfLayout.js plus a 2-line header (diff checked).
- Generated files: npm ci + npm run build on the head reproduces dist with no diff; bundle-agent-notebook.mjs leaves no diff; notebooks untouched by the diff, byte-identical (cmp), 5,869,681 bytes (< 6,000,000).
- Leaks: noCompanyNames 11/11 pass; grep of added non-dist lines for paths, emails, profiles, workspace hosts: 0 hits.
- Merge with current dev: source merges clean; only dist/ rename/rename conflicts (dev moved 28 commits, ImplementPage.jsx). Coordinator must rebuild dist at merge (npm run build), not take either side.

## Findings
1. Medium DRY: two spatial-grid implementations for the same concept (label/bubble collision): app/frontend/src/lib/docgen/designs/ucCharts.js:363-371 (G=32, numeric keys, stamp dedup) and app/frontend/src/lib/valueMapTags.js:21-30 (CELL=48, string keys). Follow-up: one shared boxGrid helper.
2. Medium test quality: c66Wave812Labels.test.mjs:63-77 is not fail-first (the builder's own report says it passes on old code in Node, 10-33 ms vs 150 ms budget); `placed` filter `g.x !== undefined && i >= 0` (line 70) is tautological; `ok` (line 73) returns true on a clash and `clash` only feeds a message. The real fail-first proof is w86Pdf600 "must fail before" plus w63Scale600.
3. Low flake risk: wall-clock thresholds in tests (c66Wave812Labels.test.mjs:68 `took < 150` ms in a unit test; w86Pdf600.ui.test.mjs:96 now <= 0.85 x before, min of 3 runs). Builder reported dev at 2888 vs reference 2999 ms, i.e. margin depends on machine.
4. Low scope: reports/c83/fix806paint_result.md is a prior session's result whose last line is "BLOCKED PDF speed-up needs a pdfLayout redesign"; merging it to dev leaves a stale BLOCKED report (q1257 supersedes it).
5. Low perf: ResultsPage.jsx:1254 adds `view` to the useMemo deps, so the doc model is rebuilt on every return to the Overview (was cached across view switches). Acceptable trade for first paint.
6. Very Low: pdfLayout.js widths cache (one entry per font+line text) is unbounded within a build; released with the layout closure per buildAgentPdf call.

## Local tests (3 files max)
- backend/test/noCompanyNames.test.js: 11/11 pass
- frontend/test/c66Wave812Labels.test.mjs: 7/7 pass
- frontend/test/ui/w86Pdf600.ui.test.mjs (clean checkout of head, local Chromium): 3/3 pass; PDF 5066 ms, 4,465,468 bytes; layout 2239 ms vs reference 3276 ms (68%, threshold 85%); all pages laid out identically to the pre-redesign layout. Local evidence only; the serverless CI run is the coordinator's.

Workspace assets created: none (D-33). Not done here (non-goals): no fix, no merge, no push to q1257.
DONE 1325c7fc546f050fb1038757151144475eab3339
