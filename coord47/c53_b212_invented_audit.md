PARTIAL
b212 non-CUJ requirement audit (INS-AMR-28). Read-only; no branch, no commits, no edits. Base: inspire origin/dev 4207fb20d; ops coord47/ledger.md and ~/c52/ops/kwalk.

## Coverage (denominators)
- 980 numeric comparison lines in 492 test files (app/frontend/test, app/backend/test, app/agent/tests/unit, app_shell/web/test; fixtures and .ipynb excluded). Raw hits: /tmp/b212/thr.txt (3,223 lines before filtering).
- I read about 45 of those lines in 8 files, plus kwalk/checks.mjs. I did NOT read the other ~930. The table below is therefore a sample, not the full audit. What is left is listed at the end.
- Source check: coord47/ledger.md has INS-AMR-01..29 and the app ledger (app/docs/requirements/ledger.md, 1,292 lines). A row counts as Amr-sourced only if its Ask column quotes Amr ("(Amr)" or a verbatim quote).
- I could NOT find req593_amr_verbatim.md or req593_todos.md anywhere (repo, ops, worktrees). The REQ-593 numbers (D1, D2 and so on) cannot be traced to Amr's words.
- "Time wasted" is a proxy: the number of commits on the file whose subject matches fix/relax/retarget/margin/flak/tighten/red (git log origin/dev). It is not measured builder time. Files rank by that count, not by the single rule's own churn.

## Table (file:line | rule | claimed source | Amr-sourced | blocks CUJ | recommend)
| # | file:line | rule | claimed source | Amr-sourced | blocks CUJ | recommend |
|---|---|---|---|---|---|---|
| 1 | kwalk/checks.mjs:209 | main JS bundle margin >= 50,000 B under 1.3 MB | REQ-066 "under 1,300,000 bytes with real margin" | no: 50,000 is an agent number; REQ-066 is not an Amr quote | no | drop the 50,000 margin; keep nothing, or keep the 1.3 MB only if Amr wants it |
| 2 | app/frontend/test/c27PdfSize.test.mjs:54,71 | PDF < 4,000,000 B | REQ-563 "under 4 MB" | no: the REQ-563 Amr quote ("ugly pdf ... make them beautiful ... executive") has no size. 3.9 MB margin already dropped (D-C53-02) | no: the real limit is the 8 MiB save route cap (c33PdfFit.test.mjs:20) | relax to the 8 MiB cap, drop the 4 MB |
| 3 | c33PdfFit.test.mjs:20,58,401 | PDF <= 8 MiB | technical save-route cap | no (system limit) | yes: a bigger PDF cannot be saved | keep |
| 4 | c33PdfFit.test.mjs:176 | body text 10-12 pt | REQ-593 D1 D2 | no: REQ-593 quote is "MUST FIX" with 3 screenshots; 10-12 pt is an agent number | no | relax to "readable"; drop the 12 pt upper bound |
| 5 | c33PdfFit.test.mjs:144 | text contrast >= 4.5:1 | REQ-593 D1 D2 (WCAG) | no (agent standard) | no | drop or move to a non-blocking check |
| 6 | c33PdfFit.test.mjs:265 | <= 28 px empty above/below a graphic | REQ-593 / REQ-668 | no | no | drop |
| 7 | c33PdfFit.test.mjs:55,391 | PDF has > 10 pages, > 600 pages | c25_export 600-use-case catalog | partly: Amr's 600-use-case scale is in the CUJ (cuj.md "600 use cases"); the page counts are not | yes for 600 | keep the 600 case; drop "> 10" |
| 8 | c26DocBeauty.test.mjs:68,77 | PDF page filled >= 55% (>= 50% per UC) | commit 2c64dd2ff, REQ-563 | no: "easy to read" only; 55/50 are agent numbers (and src fills to 70%, 53ac78845) | no | drop; keep "no near-empty page" if wanted |
| 9 | c26DocBeauty.test.mjs:86,87 | deck text >= 12 pt, >= 90% of text 14 pt+ | REQ-563 | no | no | drop the 90% rule; keep >= 12 pt only as a smoke check |
| 10 | c26DocBeauty.test.mjs:119 | Word text >= 11 pt | REQ-563 | no | no | drop |
| 11 | c26DocBeauty.test.mjs:225,226,285 | shape alignment tolerance 0.03 in, 0.02 in, size ratio 2x | REQ-593 L5h | no | no | drop |
| 12 | c26DocBeauty.test.mjs:249,154 | pill height <= 0.4 in; card >= 1 x 0.6 in | REQ-593 L5h | no | no | drop |
| 13 | implementTower.ui.test.mjs:272,1211,1212 | box >= 220 px, use case >= 330 px, list width within 1 px | REQ-143/152/206/323 (agent-tagged) | no | no | relax to "visible, not clipped" |
| 14 | implementTower.ui.test.mjs:544,1168,1171 | page width <= 1440, no second scrollbar, name on one line | REQ-143/152 | no (UI polish) | no | relax |
| 15 | app_shell/web/test/daily.test.mjs:457 | phone tap targets >= 40 px | REQ-506 | no | no | drop (generated App on a phone is not in the CUJ list) |
| 16 | app_shell/web/test/layouts.test.mjs:64,136,421,442,464 | each section holds >= layout min_items | REQ-506 layouts | no | no | relax |
| 17 | kwalk/checks.mjs:156 | header height <= 72 px (no wrap) | walk check, no REQ named | no | no | drop |
| 18 | c26DocBeauty.test.mjs:53,95 | solution printed <= 1 time per slide; a UC takes <= 1 slide | REQ-563 / REQ-593g | yes: Amr 30 Nov "one page/slide for each use case" (REQ-593g) | yes | keep the 1-per-UC rule; drop "solution <= 1 time" |
| 19 | hub.test.mjs:439,460 | dashboard shows >= 5 (or >= 4) charts | REQ-506 | no | no | relax to "at least one chart" |
| 20 | c33PdfFit.test.mjs:347,368 | value box / last block ends above the footer | REQ-668 | partly: Amr REQ-593g asked for the UC page layout | yes (clipped text) | keep |

## Churn by file (proxy for time wasted; fix-like commits / all commits on the file)
implement.ui.test.mjs 67/99; v140_implement_test.py 66/102; uiSupport.mjs 65/85; implementApp.ui.test.mjs 45/63; implementWizard.test.js 40/59; showcase.ui.test.mjs 34/45; implementScope.ui.test.mjs 32/51; valueCardBoxes.ui.test.mjs 31/31; implementTower.ui.test.mjs 30/48; c25AgentPptx.test.mjs 28/28; c33PdfFit.test.mjs 25/26; c26DocBeauty.test.mjs (not in the top 45 list by this proxy). Most of these churn counts come from the whole file, not from the thresholds. I did not separate them.

## Findings that matter
1. Invented numbers, none traceable to an Amr quote: 50,000 B bundle margin, 4 MB (and 3.9 MB), 10-12 pt, 4.5:1, 28 px, 55%/50% page fill, 90% at 14 pt, 11 pt Word, 0.03 in/0.02 in tolerances, 220/330/1440 px, 40 px targets, 72 px header.
2. REQ-593 (38 todos C1-C6, D1-D12, W1-W6, P1-P6, M1-M4, B1-B4) is the parent of most doc-layout rules. Its ledger row quotes only "THIS IS MUST FIX" and 3 screenshots. The todo list and verbatim file are not in any repo I can read. Until they are found, treat D1-D14 numeric rules as agent-set.
3. Amr-sourced and CUJ-blocking, keep: one PDF page / PPTX slide per use case with UC id in the title (REQ-593g); the 8 MiB save cap; 600-use-case export; value box/last block above the footer.
4. Requirements flagged as not set by Amr that I could not classify further: all the min_items / chart-count rules (REQ-506) and the Implement-page geometry rules (REQ-143, 152, 206, 323).

## Not done / left
- About 930 of 980 numeric lines unread; app/backend/test and app/agent/tests/unit (v1xx, v2xx) not classified; ops coord47 walk scripts: only kwalk/checks.mjs read. coord47/ci not read for thresholds.
- The top-20 is by a churn proxy, not measured builder time. No per-fix-commit time data was computed.
- Recommendations are mine; no test was run, none changed. Lines added/removed: src 0, tests 0.
