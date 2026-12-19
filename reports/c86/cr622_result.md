REQ-622 ALREADY-ON-DEV 587b852e0 (exceljs writer), 689dd6e2a (test): app/frontend/test/req610Overview.test.mjs, 6 pass 0 fail on origin/dev 43b998d47 (node --test, local). The Use cases sheet has a styled header (bold, solid fill), per-column widths, frozen header row and ID column, an autoFilter over every header cell, and 15-20 default columns (REQ-656 test in the same file).
Not covered: the By domain and Data used sheets have header styling and widths but no filter or frozen pane; the row asks for the export users filter, which is the Use cases sheet.
Not walked: no live walk, the test reads the generated xlsx XML.
DONE ee6508575
