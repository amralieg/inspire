# W13: decided tests that contradict newer requirements (read-only dossier)

Base `0f56927b8`, branch `scratch/w13-contradictions`. Nothing in `src/` or `test/` was changed; every diff below is a proposal.

## How this was checked
- **Node doc tests (c33PdfFit, c43DocInfo, c27xPdf, c27xDocx):** run locally; the raw failing lines are quoted.
- **Python tests:** run locally, 11 of the 20 files from `rg -l 'AI0[0-9]-UC' app/agent/tests` fail; the raw lines are quoted.
- **Browser UI tests (fx114 W5/W7/W8/W9, t587, reviewList):** NOT run. Chromium needs `libatk-1.0.so.0`, which needs root to install, so every UI test fails at launch (`error while loading shared libraries: libatk-1.0.so.0`). The verdicts for these come from reading the test, the source and `git log`/`git show`. Run them on Databricks serverless to confirm the exact assertion that fires.
- **Ledger gap:** the public `ledger.md` stops at REQ-799 and has no REQ-808, REQ-811, REQ-813, REQ-814 or REQ-815. For those rows I cite the code comment, the c44 test header and the commit date. The coordinator's working copy has the row text, so please verify my paraphrase of it.

## Verdict summary

| # | Test | Verdict | Newer requirement |
|---|---|---|---|
| 1 | fx114 W5 | cause not isolated (no browser); probably the in-memory-bytes change | REQ-664/665 (c43) |
| 2 | fx114 W7 | test over-specifies (A4 0.6..0.8); app chose 4:3 on purpose | REQ-663 (c43) |
| 3 | fx114 W8 | test stale: asserts the old read-from-workspace path | REQ-664/665 (c43) |
| 4 | fx114 W9 | test stale: the failure it plants can no longer happen from the wizard | REQ-664/665 (c43) |
| 5 | t587 REQ-603 | **TEST WRONG from birth**: it asserts the opposite of REQ-603's own row | REQ-603 itself, REQ-641 |
| 6 | reviewList pills | test stale | REQ-814 (c44, 2026-12-06) |
| 7 | c33PdfFit REQ-667 | test stale (labels); the content it wants is present | REQ-808 (c44) |
| 8 | c43DocInfo x2 | test stale and duplicated by c44ExecSummary | REQ-808 |
| 9 | c27xPdf A1 | test stale (same as 7) | REQ-808 |
| 10 | c27xDocx B2 | **OWNER DECISION**: the test may be right (192 words vs "very short") | REQ-808 vs REQ-564 |
| 11 | 11 py files (36 failing tests) | mechanical id format and numbering change; the planned-run and merge tests need a run-seq fixture, not a regex | REQ-811 (c44, 2026-12-06) |

---

## 1. fx114GenerateDocsWizard W5 (`test/ui/fx114GenerateDocsWizard.ui.test.mjs:212`)
- **Assertion lines:** `:226` `dialog.locator('[data-doc-plan-file]').count() === plan.length`; `:235` `failed.innerText()` matches `/The workspace refused the write/`; the `files ready` text check follows at `:236`.
- **Encodes:** FX-115 (translate once, one file set per language, a failed save names its file and the reason, the rest are saved).
- **Newer change:** c43 squash `9b48246e1` (2026-12-05) changed `generateDocs.onFile(name, state, message, bytes)`. A failed save now keeps the made bytes (`REQ-665: a made file stays downloadable from memory when the workspace save fails`). The panel row for a failed file now also renders a Download button. Pages also changed: `docPages` skips the `include` page when only infographic or Excel is picked (REQ-662).
- **Root cause: not isolated.** I cannot see which of the three assertions fires without a browser. The test expects the failed row text, the `N files ready` line and the save list. Those still look compatible with the code, so the break is probably in the page flow (`Add a language` is reached after one `Next`) or in the review-page `[data-doc-plan-file]` rows. I did not confirm either.
- **Verdict:** unknown. Run it on serverless and send the failing assertion before changing anything. I do not think the test is contradicting a requirement.
- **Proposed change:** none yet.

## 2. fx114 W7 (`:273`, assertion `:288`)
- **Quote:** `assert.ok(t.natural > 0.6 && t.natural < 0.8, 'REQ-663 thumb ...: the picture is one A4 page (... A4 is 0.707)')`.
- **Encodes:** REQ-663 (2026-12-02 20:48Z): "Style and color previews show a readable rendered page sample per style (not a tall unreadable strip)". The test narrowed this to "A4 shaped". The row does not say A4.
- **Newer change:** c43 squash `9b48246e1`, `GenerateDocsDialog.jsx` `pageOne`: "REQ-663: the thumbnail is the top of the infographic cut to a 4:3 window (width x 0.75), big enough to read". The `<img>` box is `aspect-[4/3]`, and the dialog widens to `max-w-5xl` on the Style page. Before that it was `w*1123/794`.
- **Verdict:** the app meets the requirement as written (not a tall strip, readable, at least 96 px). The A4 range is test over-specification. This is a product choice, not a bug. Flag it to the owner if A4 matters.
- **Proposed diff (not applied):**
```diff
-      assert.ok(t.natural > 0.6 && t.natural < 0.8, `REQ-663 thumb ${i}: the picture is one A4 page (width/height ${t.natural.toFixed(3)}, A4 is 0.707)`);
-      assert.ok(t.w >= 96, ...
+      assert.ok(t.natural >= 1, `REQ-663 thumb ${i}: a page sample, not a tall strip (width/height ${t.natural.toFixed(3)})`);
+      assert.ok(Math.abs(t.w / t.h - t.natural) < 0.02, `REQ-663 thumb ${i}: shown undistorted`);
+      assert.ok(t.w >= 96, ...
```

## 3. fx114 W8 (`:297`, assertion `:310`)
- **Quote:** `assert.equal(be.calls.exports.at(-1), `${GENERATED}/acme/docs_42/${f.name}`, 'REQ-665: Download reads the saved path of ...')`, plus `:309` `assert.ok(dl, ...)`.
- **Encodes:** REQ-665 (2026-12-02): "Every file the Generate docs wizard makes downloads ... from the wizard and from the use case page". The test additionally pins how: through the workspace export route at the saved path.
- **Newer change:** c43 squash `9b48246e1`, `GenerateDocsPanel.jsx`: `onClick={() => (s.bytes ? saveBlob(new Blob([s.bytes]), f.name) : onDownload?.(path, f.name))}`. The comment in `generateDocs.js`: "REQ-664/665: the wizard downloads it from memory, not through the workspace". So the wizard no longer calls the export route, and `be.calls.exports` stays empty.
- **Verdict:** the test pins the old mechanism. The requirement (a download happens, with the right filename) is still met. The fallback path (`onDownload` with the saved path) remains for rows with no bytes.
- **Proposed diff (not applied):**
```diff
-      assert.equal(be.calls.exports.at(-1), `${GENERATED}/acme/docs_42/${f.name}`, `REQ-665: Download reads the saved path of ${f.name}`);
+      const saved = be.calls.saves.find((s) => s.name === f.name);
+      assert.ok(saved, `REQ-665: ${f.name} was saved`);
+      assert.equal(be.calls.exports.length, 0, 'REQ-665: the wizard downloads from memory, not through the workspace');
       assert.equal(dl.suggestedFilename(), f.name);
```
  The "path the save answered" case should move to the use-case-page or Assets download test (`c25DocActions`), which exercises `onDownload`.

## 4. fx114 W9 (`:319`, `:331-333`)
- **Quote:** `be.calls.bytes = {}; await dialog.getByRole('button', { name: 'Download ...' }).click(); const alert = page.locator('[data-file-problem]'); await alert.waitFor(...)`.
- **Encodes:** REQ-664 (2026-12-02): "Errors raised inside the Generate docs dialog show inside the dialog (above it in z-order)". The test makes the error by deleting the saved copy on the backend.
- **Newer change:** same c43 change as W8. The row holds the made bytes, so Download never reads the backend and no error is raised. `alert.waitFor` times out.
- **Verdict:** the z-order requirement is still valid. The planted failure no longer exists on the Download button. Use a route that still reads the workspace: View on a viewable file (`onView`, only shown for `state === 'done'`), or Go to document.
- **Proposed diff (not applied):** keep everything, change the trigger:
```diff
-    await dialog.getByRole('button', { name: `Download ${name}`, exact: true }).click();
+    await dialog.getByRole('button', { name: `View ${name}`, exact: true }).click(); // the saved copy is gone: View still reads the workspace
```
  This requires the file to be `isViewable`; check that a PowerPoint is. If it is not, make the fixture a viewable kind or use Go to document.

## 5. t587Ui05Links "REQ-603: /api/relationships is not asked before Next on Classify" (`test/ui/t587Ui05Links.ui.test.mjs:251`, assertion `:256`)
- **Quote:** `assert.equal(before, 0, 'no links read while Classify is shown')`. The test header says: "the links read is not asked while the person is on Classify; it starts after Next".
- **Ledger:** REQ-603 (2026-11-30 23:55Z) ends with: "-> Links run automatically once Classify finishes (both paths), no click needed." Related: REQ-641 (2026-12-02): "Next is disabled while Classify, Links or Domains is still running".
- **App:** `StartWizard.jsx:405` "REQ-603: the Links read starts when Classify finishes, so the one Links step stays mounted (hidden) from then on", and mounts the Links step once `draft.tables.length > 1`.
- **Verdict: THE TEST IS WRONG, and was wrong when it was added** (squash `9b48246e1`, 2026-12-05): it is labelled REQ-603 but asserts the opposite of REQ-603's own row. The app is right.
- **Proposed diff (not applied):**
```diff
-// REQ-603: the links read is not asked while the person is on Classify; it starts after Next and Links shows progress or a result on arrival.
-test('REQ-603: /api/relationships is not asked before Next on Classify, and Links shows progress on arrival', async () => {
+// REQ-603: the links read starts by itself when Classify finishes (no click), and Links shows progress or a result on arrival.
+test('REQ-603: /api/relationships is asked once Classify has finished, before Next, and Links shows progress on arrival', async () => {
@@
-    assert.equal(before, 0, 'no links read while Classify is shown');
+    assert.ok(before >= 1, 'REQ-603: the links read started on its own when Classify finished');
```
  Keep the existing `until(... [data-wiz-joins-loading] ...)` check.

## 6. reviewList "on a run whose priority is a number, the inline priority pills ... use the tier of each score" (`test/ui/reviewList.ui.test.mjs:173`)
- **Quote:** `:192` `assert.ok(await pill('High').isVisible(), 'REQ-658: the priority pills show inline...')`; `:193` `for (const [name, count] of [['U-High', 1], ['V-High', 1], ['High', 1], ['Medium', 1]])`; `:200` `await pill('High').click()`.
- **Encodes:** REQ-658 (2026-12-02): "Use cases tab: remove the sort tiles ..., show primary filters inline" (priority pills inline), plus the Ultra High..Low tier pills.
- **Newer:** REQ-814/815 (c44, squash `754960000`, 2026-12-06; no ledger row here). `ResultsPage.jsx:1898`: "REQ-658, REQ-814: the tier pills (Invest, Plan, Explore, Investigate) are a primary filter, inline; they replace the Ultra High .. Low pills." The new `c44TierFilter.ui.test.mjs` asserts `no ${name} filter` for Ultra High, Very High, High, Medium and Low. The two tests directly contradict each other.
- **Verdict:** test stale. Only its pill block is affected. `data-stat="High Priority"` (3) and the 6.0 case still hold on the quality field.
- **Proposed diff (not applied):** replace the pill assertions at `:192-202` with tier-name pills. The tier of each use case is computed from score and feasibility (`tiersOfUseCases`), so read the expected tier from the badge instead of hard-coding it:
```diff
-    const pill = (name) => page.getByRole('button', { name: new RegExp(`^${name}\\s*\\d+$`) });
-    assert.ok(await pill('High').isVisible(), 'REQ-658: the priority pills show inline, with More filters closed');
-    for (const [name, count] of [['U-High', 1], ['V-High', 1], ['High', 1], ['Medium', 1]]) { ... }
-    assert.equal(await pill('Low').count(), 0, ...);
+    const tierPill = (t) => page.locator(`[data-tier-filter="${t}"]`);
+    assert.ok(await tierPill('Invest').isVisible(), 'REQ-658/814: the tier pills show inline, with More filters closed');
+    for (const q of ['Ultra High', 'Very High', 'High', 'Medium']) assert.equal(await page.getByRole('button', { name: new RegExp(`^${q}\\s*\\d+$`) }).count(), 0, `REQ-814: no ${q} pill`);
```
  The `await pill('High').click(); assert.deepEqual(await shownNames(page), ['Alpha basket'])` step becomes a tier-filter step over the rows' `[data-tier-badge]`, as in `c44TierFilter.ui.test.mjs`. The 6.0 must-exclude intent moves to the `High Priority` stat assertion, which stays.

## 7. c33PdfFit "REQ-667: the executive summary is one page with the situation, top opportunities, first moves and risks" (`test/c33PdfFit.test.mjs:103`, assertion `:107`)
- **Raw failing line:** `✖ REQ-667: the executive summary is one page ...` -> `AssertionError: executive summary has no /business situation/i`.
- **Encodes:** REQ-667 (2026-12-02 20:48Z): "Rewrite the executive summary: business situation, top opportunities with value, recommended first moves, risks; one page". The test looks for those four phrases as headings.
- **Newer:** REQ-808 (c44, first in code `c16c8a3cd`, 2026-12-06): the summary is five labelled paragraphs, answer first: The opportunity, The story, What Inspire did, Where to start, Next step; the PDF adds a `Risks` heading after them (`agentPdf.js:763-765`, key `doc_exec_risks`). Max 300 words (`c44ExecSummary`).
- **Checked:** with the `c27x_fixture` args the executive page is exactly one page (`used 793 <= room 979`), and the text contains the situation (The opportunity, The story), the top opportunities (Where to start), the first moves (Next step) and Risks. So REQ-667's content is met; only the wording differs.
- **Verdict:** test stale on labels. The app is right.
- **Proposed diff (not applied)** (`:107`; `c27xPdf.test.mjs:20` takes the same change):
```diff
-  for (const heading of [/business situation/i, /top opportunities/i, /first moves/i, /risks/i]) assert.match(text, heading, `executive summary has no ${heading}`);
+  for (const heading of [/The opportunity\./, /Where to start\./, /Next step\./, /Risks/]) assert.match(text, heading, `executive summary has no ${heading}`); // REQ-667 content under REQ-808 labels
```
  Also update the two test titles to say REQ-808.

## 8. c43DocInfo, two REQ-667 tests (`test/c43DocInfo.test.mjs:14`, `:22`)
- **Raw failing lines:**
  - `:14` `Expected values to be strictly deep-equal: actual [ 'The opportunity', 'The story', 'What Inspire did', 'Where to start', 'Next step' ] expected [ 'Situation', 'Top use cases by value', 'Value at stake', 'Next steps' ]`
  - `:22` `The input did not match the regular expression /^Top use cases by Inspire Score\. 1\. Alpha /. Input: 'The story. Acme sells goods.'`
- **Encodes:** the c43 first cut of REQ-667 (four paragraphs, "Situation / Top use cases by value / Value at stake / Next steps").
- **Newer:** REQ-808 (2026-12-06) replaced `execSummaryParas`; it also renders a story paragraph, so `p[1]` is "The story." The tests are superseded by `c44ExecSummary.test.mjs` ("five labelled paragraphs in order", "no value leads with the top use case by Inspire Score").
- **Verdict:** stale and duplicated. The third test in the file (REQ-662 docPages) still passes and should stay.
- **Proposal:** delete the two REQ-667 tests (coverage is in c44ExecSummary), or rewrite them to the c44 expectations:
```diff
-  assert.deepEqual(p.map((x) => x.split('.')[0]), ['Situation', 'Top use cases by value', 'Value at stake', 'Next steps']);
-  assert.match(p[1], /1\. Beta .*2\. Gamma .*3\. Alpha /);
-  assert.match(p[2], /1 use case has no value yet/);
-  assert.match(p[3], /Start with Beta/);
+  assert.deepEqual(p.map((x) => x.split('.')[0]), ['The opportunity', 'The story', 'What Inspire did', 'Where to start', 'Next step']);
+  assert.match(p[3], /1\. Beta .*2\. Gamma .*3\. Alpha /);
+  assert.match(p[0], /1 use case has no value yet/);
+  assert.match(p[4], /Start with Beta/);
```
  I did not check the `p[0]` "no value yet" wording on this fixture; verify when applying. The second test becomes `assert.match(p[3], /^Where to start\. 1\. Alpha /)`.

## 9. c27xPdf A1 (`test/c27xPdf.test.mjs:15`, assertion `:20`)
- **Raw failing line:** `✖ A1: REQ-667 the executive summary is one page: ...` -> `AssertionError: the summary has no /business situation/i`; actual begins `data-section="executive"> The opportunity Executive Summary 17 Use cases ... The opportunity. Retail has 17 AI use cases; the strongest is Rebalance Stock Across Warehouses ...`.
- Same cause, requirement and proposal as item 7. Its A3 (no domains list) passes.

## 10. c27xDocx B2 (`test/c27xDocx.test.mjs:29`, assertion `:34`)
- **Raw failing line:** `✖ B2: REQ-564 the executive summary is a heading and 80 words or fewer, ...` -> `AssertionError: summary words 192 <= 80`.
- **Encodes:** REQ-564 (27 Nov), the owner's verbatim: "execu summey very short, not in own page, no domains list". The `<= 80` is the test's own reading of "very short".
- **Newer:** REQ-808 (2026-12-06): five labelled paragraphs, up to 300 words (`storyParts.js`); `docxDoc.js:151` renders all five under "Executive summary".
- **Verdict: OWNER DECISION. The test may be right.** 300 words is not "very short" by REQ-564's wording. REQ-667 said "one page", which is compatible with 192 words, but REQ-808 never says it supersedes REQ-564's brevity. The two coexist in the ledger as written. If the owner confirms REQ-808 wins, relax the limit:
```diff
-test('B2: REQ-564 the executive summary is a heading and 80 words or fewer, with no page break before the next section', () => {
+test('B2: REQ-808 the executive summary is a heading and 300 words or fewer (five labelled paragraphs), with no page break before the next section', () => {
-  assert.ok(n <= 80, `summary words ${n} <= 80`);
+  assert.ok(n <= 300, `summary words ${n} <= 300`);
```
  Otherwise the app side is a fix: shorten the Word version (drop "What Inspire did" and "The story"), which would also diverge from the PDF. Note that `docxDoc.js:147` still uses `pageBreak: true` on the executive heading; B2 only checks the body, so that line is not what fails.

## 11. Python: old `AIxx-UCyy` id format (`rg -l 'AI0[0-9]-UC' app/agent/tests`)
- **Encodes:** the old rule: ids are `AI<domain-or-plan no>-UC<n>`, numbered per domain, and a planned run's number is its plan order (`AI02-` for plan 2).
- **Newer:** REQ-811 (c44, `767d18c2a` and `0394da2bc`, 2026-12-06), from `test_req811_ucid.py`: "use case ids are AIxxxUCyyy (run number, use case number); the run number is unique across runs in one Inspire database". `claim_run_seq()` takes it from `__inspire_run_seq` (max + 1), once per session and plan. `_number_by_domain` numbers `inspire_use_case_id(run_seq, i)` with no dash, three digits, sequentially (for an unplanned run, grouped by domain first, one counter across domains, not per domain).
- **Scope:** `rg` finds 20 `.py` files (plus `c36_artifacts_base_sequence.json`). 11 fail; 9 pass (`rc7p_work_postgres`, `v144_app_chrome`, `v144_app_ops`, `v146_lakebase_build`, `v147_app_ai`, `v200_kinds_ask_genie`, `a07_shared_findings_wired`, `c41_refvalue`, `test_req811_ucid`: the old string only occurs in comments or in fixtures that are not compared). Command: `pytest -q -p no:cacheprovider --tb=line` on the files, in groups of three.
- **Verdict (all):** tests stale, the app is right. Proposed change: build the expected ids with the shipped helper (`agent_ns["inspire_use_case_id"](run, n)`) and give planned-run fixtures a run number through `FakeRunSeqSpark` from `test_req811_ucid.py` (so "plan 2" is no longer "AI02"). Never hard-code `AI001UC001` in more places than needed.

| File::test | Failing line | Raw | Proposed change |
|---|---|---|---|
| `test_c28_ids.py::test_agent_numbers_new_use_cases_as_aix_ucx` | `:22` | `assert ['AI001UC001'... 'AI001UC003'] == ['AI01-UC01',..., 'AI02-UC01']` | `== ["AI001UC001", "AI001UC002", "AI001UC003"]`; rename the test (it is no longer "aix_ucx"). It overlaps `test_req811_ucid`. |
| `v120_integration_3_test.py::test_provisional_ids_follow_the_generation_ids_without_any_score` | `:527` | `assert [('AI001UC001...'Sales', 9.5)] == [('AI01-UC01'...'Sales', 9.5)]` | expected `("AI001UC001","Ops",0.0), ("AI001UC002","Ops",9.9), ("AI001UC003","Sales",9.5)` |
| `v120_integration_3_test.py::test_number_by_domain_keeps_the_given_order_within_each_domain` | `:537` | `assert [('AI001UC001...01UC003', '')] == [('AI01-UC01'...02-UC01', '')]` | expected `AI001UC001/002/003` (Ops, Ops, ""). |
| `v120_integration_3_test.py::test_good_and_high_final_list_is_renumbered_in_final_rank_order[Good,High]` | `:554` | `IndexError: list index out of range` | the `priorities` dict is keyed by the old ids, so the scorer misses; key it as `{inspire_use_case_id(1, i): ...}` and change the expected list at `:556` |
| `a07_usecases_shared_columns_test.py::test_d_a_planned_run_writes_its_merged_rows_under_its_own_ai_number` | `:132` | `AssertionError: ['AI001UC001', 'AI001UC002']` (assert `i.startswith("AI02-UC")`) | with a run-seq fixture that gives plan B the number 2: `startswith("AI002UC")` and `["AI002UC002"]` for the merged row. |
| `a07_concurrency_test.py::test_check1_interleaved_runs_number_disjoint_ids` | `:103` | `AssertionError: ['AI001UC001', ... ]` (`startswith("AI02-UC")` fails for run two) | plan order no longer gives the number: back both runs with one `FakeRunSeqSpark`; run one `AI001UC`, run two `AI002UC`. |
| `a07_concurrency_test.py::test_check1_tracking_swap_is_scoped_to_the_run_own_ids_and_stage_table` | `:112` | `assert "session_id = 5551234 AND id LIKE 'AI001UC%'" != "session_id = 5551234 AND id LIKE 'AI001UC%'"` | same fixture: the two runs currently both claim run 1, so the predicates are equal. Rows at `:114` become `AI001UC001/002`, `AI002UC001/002`. |
| `a07_concurrency_test.py::test_check5_a_single_unplanned_run_is_unchanged` | `:173` | `assert ['AI001UC001'... 'AI001UC003'] == ['AI01-UC01',..., 'AI02-UC01']` | expected `["AI001UC001","AI001UC002","AI001UC003"]` |
| `a07_concurrency_merge_test.py` x7 (`check1`, `check2`, `check3` x2, `check4` x3) | `:152`, `:165`, `:173`, `:191`, `:218` | `AssertionError: []`; `assert [] == ['AI01-UC01', 'AI01-UC02']`; `{'results_json': '{}', 'processing_status': 'running', ...}` | the `_results(n, k)` helper builds old-format ids, so the writer's own-run filter (`id LIKE 'AI00<run>UC%'`) drops them all and nothing merges. Build `_results` with `inspire_use_case_id(run_no, i)` and the expected ids likewise. The check4 "running" rows are the same cause. I did not run a patched copy; confirm on serverless. |
| `v120_run_offline_smoke_test.py::test_run_balanced_end_to_end` | `:256` | `AssertionError: ['AI001UC001', 'AI001UC002', 'AI001UC003', 'AI001UC004']` (`len(final) == 3`) | the scorer is keyed on old ids, so a use case that should be dropped is scored back in; key it with the new ids. |
| `v120_run_offline_smoke_test.py::test_run_user_domain_gets_coverage_pick_in_strict` | `:303` | `AssertionError: assert (2 == 1)` | `uc_id.startswith("AI01-")` never matches, so "Low" is not used; use `startswith("AI001UC")` or the id helper. |
| `c36_artifacts_test.py::test_3_flag_true_prompt_sequence_identical_to_base` | `:279` | `AssertionError: flag true must produce exactly the base artifacts` | the recorded base `unit/c36_artifacts_base_sequence.json` holds old ids. Re-record it with `C36_RECORD_BASE=1` (the test supports it) after the id change; the prompt sequence itself (`:278`) passes. |
| `a04_coverage_test.py::test_12`, `test_15`, `test_17` | `:300`, `:327`, `:397` | `assert 'covered_by:AI001UC001' == 'covered_by:AI01-UC01'` | expected `covered_by:AI001UC001` |
| `v120_elite_run_smoke_test.py::test_ultra_high_run_end_to_end` (`:175`), `..._with_user_domains_keeps_them_and_never_reclusters` (`:246`) | | `assert ['AI001UC001'... 'AI001UC004'] == ['AI01-UC01',..., 'AI02-UC02']` | expected `AI001UC001..004` |
| `v120_elite_run_smoke_test.py::test_good_and_high_keep_the_base_use_cases_and_renumber_them_in_final_rank_order[...] x4` | `:328` | `LLM call sequence differs from the base notebook beyond the post-selection alignment` | the base-notebook comparison maps ids with `inspire_display_use_case_id`; confirm that helper still produces the old display form for the new ids. If it does not, this one is an app/test mismatch to investigate, not a plain fixture update (I did not trace it). |
| `c33_match_test.py::test_phase_2_writes_the_accepted_inputs_as_use_cases_with_ai_uc_ids_in_the_same_session` | `:380` | `assert 'AI001UC001' == 'AI01-UC01'` | expected `AI001UC001` |
| `v120_elite_decision_test.py::test_finalize_orders_domains_by_best_member_and_renumbers` | `:364` | `assert [('c', 'AI001...'AI001UC005')] == [('c', 'AI01-... 'AI03-UC01')]` | expected ids `AI001UC001..005`, one counter across domains. |

Of the python rows, the ones I am least sure are pure fixture updates are the 7 `a07_concurrency_merge` rows and the 4 `v120_elite_run_smoke` parametrized rows. For those two groups the proposal is a hypothesis from the assertion text and the code, not a verified patch.

## Failures seen that are NOT in the brief (not analysed)
- `c33PdfFit.test.mjs`: `C33 D5 ... recorded NYC Taxi strategy PDF` (needs Playwright), `REQ-593 D1 D2`, `REQ-593 D12`, `REQ-593 L5g`, `RC2-W4-02 W4-03`, `c30 pdfK`, `c30 docK`. They failed here; I did not check whether they are environment or content.
- fx114 W1-W4, W6 also fail locally, but only because the browser cannot launch.
