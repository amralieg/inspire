# walk616e result (REQ-616)
Base: dev c048bab06. Prior walk: walk616h (reports/c75/walk616h_result.md on origin/scratch/c78_walk616h).

## Failing check and verdict
Failing rows: ABOUT-01Start, ABOUT-Theme, ABOUT-Heading, ABOUT-Change (both viewports). Click on "About this value" is intercepted by the run-row overlay button (before:absolute before:inset-0).
Verdict: PRODUCT fault, not a walk-script fault.
Evidence (static, read from dev c048bab06):
- app/frontend/src/pages/ChoosePage.jsx:638 wraps the run-row value boxes in `data-run-aside` with `pointer-events-none ... [&_[data-saved-open]]:pointer-events-auto`. Only the saved box is re-enabled.
- ValueInfo (app/frontend/src/components/ValueInfo.jsx:13, `data-value-info`) is rendered inside the value StatBox (StatBox.jsx:19) in that aside. It inherits pointer-events:none, so a pointer click falls through to the stretched run-row button (ChoosePage.jsx:~557, before:inset-0) and opens the run instead of the tooltip.
- Same pattern is already fixed on ResultsPage.jsx:1605 with `[&_[data-value-info]]:pointer-events-auto`; ChoosePage.jsx:638 lacks it. Fix: add `[&_[data-value-info]]:pointer-events-auto` to the class at ChoosePage.jsx:638 (not applied here, per brief).
- Other rows in walk616h: VALUE-Heading NOOP-DEFECT is a walk artefact (path click already opens the panel); not product. No fix to walk script made: walk616_lib.mjs lives only on scratch/c78_walk616h, not dev.

## Rows
R01 FAIL ABOUT (Start page run row, About this value icon) product defect ChoosePage.jsx:638, static evidence above; matches walk616h Playwright "another element intercepts pointer events" message.
R02 BLOCKED live re-walk at 1440x900 and 1280x800 on a fresh scratch App not run: no screenshots REQ-616_*.png, no elementFromPoint proof. Reason: workspace-installer install plus serverless walk exceeds this brief's budget and REQ-1088 5-min wait rule; needs a follow-up brief.

No App, job, alert, dashboard or Genie space was created (D-33: nothing to delete).
BLOCKED live re-walk not run; product defect proven statically at ChoosePage.jsx:638
