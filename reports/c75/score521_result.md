C77-SCORE-MISMATCH: NOT A CODE BUG. 5.21 (stored) and 4.99 (selection pick) are both correct for the same use case at two points of one run; the expectation 4.99 was a pre-alignment snapshot.

Formula, one site for every writer: app/agent/agent/inspire_lib.py:44510 _compute_inspire_score = round(0.65 x min(10, Quality Score x 2) + 0.35 x min(10, Priority), 2); weights at inspire_lib.py:136-137. Call sites: :43191 (after the strategy alignment pass), :44535 (_apply_inspire_scores), :44897 (_cap_failed_gate_quality). Priority = 1.5 x Value + 0.5 x Feasibility (inspire_lib.py:2540-2541, compute_value_priority :2552). Display: app/frontend/src/lib/useCaseList.js:36-37 overlays a stored refined_score if present, else the stored inspire_score; app/backend/lib/reviewFigures.js:33-36 uses stored inspire_score, falling back to the same 0.65/0.35 x (quality x 2) formula. No site diverges.

Earlier note in walk189e ("0.65*2.0+0.35*7.47=3.91 does not reproduce 5.21") forgot the Quality Score x 2 step: 0.65 x 4.0 + 0.35 x 7.47 = 5.21.

Inputs, desktop use case "Merge Duplicate Customer Records" (stored sub-scores from the walk189e read of __inspire_usecases): ROI 2.8, Time to Value 4.5, Reusability 3.5, Strategic Alignment 4.75, 8 feasibility factors mean 4.54, Quality Score 2.0 (failed-gate cap, Low).
- Selection time (blind Value weights 0.80/0.10/0.10, no alignment): Value 3.04, Priority 1.5x3.04+0.5x4.54 = 6.83, score 0.65x4.0+0.35x6.83 = 4.99.
- After the alignment pass (aligned weights 0.60 ROI, 0.25 SA, 0.075, 0.075; inspire_lib.py:43187-43191): Value 3.47, Priority 7.47, score 2.6+2.6145 = 5.21 (stored).
Laptop use case "Match Duplicate Customer Records": quality 3.0, priority 7.07, stored 6.37; 0.65x6.0+0.35x7.07 = 6.37 matches.
Third use case: none exists (both sessions hold 1 use case each, see walk189e).

Divergence file:line: not a bug. The 4.99 -> 5.21 step is inspire_lib.py:43187-43191, by design (compute_value_priority docstring: Strategic Alignment carries 25% of Value only after the alignment pass). Where 4.99 was read from: the walk spot check took a pre-alignment figure (selection pick); I could not read that source row, the App schema's __inspire_candidates/__inspire_usecases deny SELECT to my user (INSUFFICIENT_PERMISSIONS on the App's schema; quoted, not retried), but 4.99 reproduces exactly from the stored sub-scores with blind weights, so the origin is established arithmetically.

Fix: none needed. Added a pinned test (passes before and after, it is not fail-first because there is no bug): app/agent/tests/unit/v130_strategy_blind_test.py::test_c77_score_mismatch_inspire_score_is_4_99_before_the_alignment_pass_and_5_21_after_it. Ran with pytest: 3 passed (-k "c77 or helper").
Open product question for Amr (not decided here): a card showing 4.99 in a selection log and 5.21 in the App can confuse reviewers; if the selection log should show the final score, that is a log-wording change. Not worked on.
Data read: my-adp (the walk189e data lives there, not my-gcp), read-only; no walks.
Lines: src +0 -0, tests +17 -0, report +1 file.
DONE c916c49f9
