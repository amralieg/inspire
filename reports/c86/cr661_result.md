REQ-661 ALREADY-ON-DEV a7f14c736 app/frontend/test/ui/req608S6.ui.test.mjs (17 tests, 17 pass, 0 fail on origin/dev 4490d0130)
REQ-661 ON-DEV: UseCaseRow.jsx renders Generate docs as a <button> with BTN_OUTLINE on every row, same base class and h-8 height as Build MVP (BTN); fail-first test 0fd777aa8 asserts border != 0px, height within 1px of Build MVP, no underline. Reverting only the className to the old text-link branch on dev turns the test red (17 tests, 16 pass, 1 fail: "row 1: REQ-661 Generate docs is a bordered button, not a text link"); restored, green again. No code change needed, no new test needed.
Not walked live (NOT-WALKED): covered by the Playwright UI test above, run locally on the build; no App created, nothing to clean up.
Not worked: nothing else in this row.
DONE 4490d0130
