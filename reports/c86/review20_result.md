# review20: Opus diff review (REQ-E2E-01 B05/B06, REQ-806 review806 follow-up)

Scratch merges only; nothing merged to dev. Created assets: none (no App, job, alert, dashboard or Genie space). Skipped steps: none.

## Part A: REQ-E2E-01 B05/B06 (origin/fix/c96_fixe2e01t, head 4a186687f)
A1 PASS B06 now requires Dashboard Published and Alert OK / Triggered / Not checked yet (mvpChecks.mjs mvpAssetsGreen), with ASSET_BAD rejecting Check failed / In the trash / Cannot read / Compute failed; labels match frontend/src/lib/implementControl.js and the tile order in ImplementControlTower (label then badge)
A2 PASS fail-first: old mvpChecks.mjs (3d0a60bf0) + new mvpChecks.test.mjs = 6 pass / 1 fail (the B06 must-fail case); with 6b06e2c83 = 7 pass / 0 fail
A3 PASS no decided test weakened: the only edited fixture (BUILT body) came in with 3d0a60bf0 and only gains asset lines; new must-keep and must-fail cases added
A4 PASS cherry-pick 3d0a60bf0 then 6b06e2c83 onto origin/dev 09b029362: clean, 3 files (mvp.mjs, mvpChecks.mjs, test), +90/-9, no reports/ file
A notes (non-blocking, Low): the Alert pattern is case-sensitive while the others use /i; review19 item 2 (session-wide text scope) stays open at Medium; a live B06 is expected to FAIL on the current build until the dashboard publishes (product gap, not a check bug)
Part A: APPROVED 3d0a60bf0 6b06e2c83 (in this order)

## Part B: REQ-806 (origin/fix/c96_fix806s, head 8de2e927a; merge base 662f97788)
B1 PASS anchored regex at every site: backend/stripAiDisclaimer.js:21 UNKNOWN_SENTENCE, frontend/src/lib/docgen/docText.js:10 MARKER_RE and :23 SCHEMA_RE all start with (?<=^|[.!?\n]\s*); closing grep for unanchored [^.!?\n]* sentence patterns in app/backend, app/frontend/src, app/shared shows no other site
B2 PASS fail-old: c806ReviewLoadTime.test.js on old strip = EXIT 1 (24.4 s); pass-new on dev + source: c806ReviewLoadTime + resultsRoutes 13 pass / 0 fail, rc5_stratDoc 4 pass / 0 fail ; rc5_stratDoc.test.mjs on old docText = 3 pass / 1 fail (158 s), the REQ-806 long-tail case
B3 PASS 20 KB tail: old 255 ms -> new 0.1-0.2 ms; 600 strings x 20 KB = 76 ms total, far under 3000 ms; the bar is unchanged
B4 PASS behaviour on normal docs unchanged: 0 output differences across 39 case x pattern checks (old vs new regex)
B5 PASS dist matches source: a local rebuild is not byte-reproducible even at the base commit (95 files differ), so I diffed hash-normalised committed dists base vs fix; the only content change is the two docText regexes (now anchored, emitted as new RegExp); the rest is chunk order
B6 FAIL clean merge: cherry-pick db43b9051, cb3650ab0, 76e9f14b9 onto dev conflicts on app/frontend/dist (rename/rename of ~46 assets plus index.html), and 76e9f14b9 adds reports/c86/fix806s_result.md
B7 FAIL residual quadratic: the \s* inside the lookbehind rescans whitespace runs; 'a.' + 20000 spaces + 20000 'b' + '. UNKNOWN_FROM_METADATA.' takes 595 ms new vs 0.2 ms with (?<=^|[.!?\n]); outputs identical on every tested case because spaces already match [^.!?\n]
B8 PASS fix806r overlap (451147c09): merge-tree shows a content conflict only in c806ReviewLoadTime.test.js (both append tests at the end; keep both) plus dist; stripAiDisclaimer.js does not conflict

Part B: CHANGES
1. Drop the \s* from the lookbehind at all 3 sites: (?<=^|[.!?\n]). Extend c806ReviewLoadTime.test.js and rc5_stratDoc.test.mjs with a 20 KB whitespace run before a long marker sentence, under the same 500 ms bar; it must fail on 8de2e927a.
2. Land source and tests only: db43b9051 plus the source/test part of 76e9f14b9 (stripAiDisclaimer.js, docText.js, c806ReviewLoadTime.test.js, rc5_stratDoc.test.mjs), as one new commit with no app/frontend/dist and no reports/ file; regenerate dist on dev at merge. cb3650ab0 (walk script only) is optional.
3. If fix806r lands first, rebase over it: in c806ReviewLoadTime.test.js keep both appended blocks, then rebuild dist once.
4. Report the exact new SHAs to cherry-pick in order.

DONE PENDING_SHA
