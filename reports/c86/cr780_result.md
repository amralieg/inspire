REQ-780 ON-DEV: ROI box removed by 9cc451ca2, 938d3f081 (use case row and card), 641956d3c (Results header ROI card, wizard ROI row, runRoi), e4e3cfd54 (part 2). Closing grep of app/frontend/src and app/backend (case-insensitive roi, runRoi): 0 hits. Remaining "roi" matches are agent data columns and prompts for effect analysis, not a UI box.
Tests on dev 4490d0130: c24RoiTune.ui (REQ-780 card shows no ROI box or text), c33Wz2FormulaBar.ui (no ROI in the 3-year box), req611S6.ui (Results header no ROI card): 18 pass, 0 fail. Also covered by req507Story and req608S6 (no ROI row). No new test needed. NOT-WALKED (no live proof run; code and tests only).
No code change, so no notebook or build step. No Apps, jobs or alerts created.
DONE b08d30828
