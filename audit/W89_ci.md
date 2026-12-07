# W89: new frontend CI failures on 4f7636988 (int/rc11)
Method: each file run alone on the base (and on e98c48e0c in a second worktree), bisected by squash commit where needed. 35 listed tests (17 distinct names collapse to 16 files + req508 lint). Contradictions are listed, not edited.

| test (file :: name) | class | cause |
|---|---|---|
| c25AgentPptx :: (a) slide sequence (test line 87, summary slide holds SUMMARY[0]) | contradiction T-593-D6 (06bf4ad96) | PPTX summary is cut to 60 words, the story paragraph keeps 2 words |
| c25AgentPptx :: (f) L5i (line 174, summary box found by SUMMARY[0]) | contradiction T-593-D6 (06bf4ad96) | same cut |
| c26DocBeauty :: (c) PPTX body 14pt / nothing below 12pt | regression fixed in 77b05209d | REQ-594m value slide brief line was 11pt |
| c26DocBeauty :: (g) infographic, standard (line 160) | PARTIAL: half-overlap fixed in 77b05209d; "73 words" left | REQ-594m brief line (15 words, decided) takes the value slide from 58 to 73 words, over the REQ-593 D6 limit of 60. Needs an owner call: trim 13 words elsewhere on the slide or lift the limit for this slide. Not a stale assertion, so not edited |
| c27xPdf :: A1 (line 20) | contradiction REQ-628 | label "What go/inspire did" |
| c33PdfFit :: REQ-808 (line 107) | contradiction REQ-628 | same label |
| c43DocInfo :: REQ-808 (line 16) | contradiction REQ-628 | same label |
| c44OnePage :: PDF one page, Word one page (line 29) | contradiction REQ-628 | same label |
| w40PptxBrief :: short form (line 16) | contradiction REQ-628 | same label |
| c28Dialog :: RC11K3-K12-04 (line 193) | contradiction REQ-608 docs#4 | one-row step strip (13960aed9); already failing on e98c48e0c |
| c32Wiz1 :: REQ-648 top 2 ticked (line 61) | contradiction REQ-830 | every run ticked by default; already failing on e98c48e0c |
| c38d02RunPlan :: C36-W1b-07 (line 16) | contradiction REQ-830 | same |
| c44Top2 :: REQ-587 5 runs (line 12) | contradiction REQ-830 | same |
| c44Top2 :: REQ-587/805 ticking another run (line 23: 3 selected expected, 4 actual) | contradiction REQ-830 | same, follows from all ticked |
| c38d02RunsEmpty :: subtitle (line 30) | contradiction REQ-587b (dc4127e93) | subtitle is now "Up to 2 runs run at a time; ..." |
| c44NoDecimals :: App formatters (line 32, "$0 saved" vs "<$1 saved") | contradiction REQ-821b | under-one money prints "<$1"; already failing on e98c48e0c |
| req507ValueStory :: L6 (line 36, $2.28M vs $2.3M) | contradiction REQ-821b | compact figures one decimal; already failing on e98c48e0c |
| req507ValueStory :: WZ6-D (line 120) | contradiction REQ-821b | same $2.28M in OLD_STORY |
| req507ValueStory :: WZ6-A (line 92, "−2.5%" vs "−3%") | contradiction REQ-821 (whole percents, 2ce89a27f) | not in the owner list: please confirm; already failing on e98c48e0c |
| req508L6cSharedSweepLint :: L6c no icon-size (the "req508Lint.mjs" suite) | regression fixed in 9756e6dcd | REQ-827 CheckAccessNow spinner `size={12}`, shared icon size is 14 |
| c44Brand :: REQ-628 no bare Inspire in backend messages | regression fixed in 63cc4a5a2 | REQ-123 schema-create refusal in backend/lib/sourceAccess.js:195 said "Inspire" |
| req526_docDesigns :: D6 x4 designs (line 93, "does not promise") | contradiction REQ-594m (0ff7aa7d7) | designs print the brief disclaimer line, not the full text |
| req526d_rtlCover :: D2 x8 (line 41, hash of LTR infographic and pages) | contradiction REQ-594m (0ff7aa7d7) | the page hash snapshot includes the disclaimer text; bisected: passes on 0ff7aa7d7~1, fails on 0ff7aa7d7 |

Counts: contradiction 30 tests (REQ-628 x6, REQ-830 x4, REQ-594m x12, T-593-D6 x2, REQ-821/b x4, REQ-587b x1, REQ-608 x1); regression fixed 3 (4 tests: c26 (c), L6c, c44Brand; plus the overlap half of c26 (g)); open 2 (c26 (g) x2, 73 words); flaky 0.
Side note: c33PdfFit also fails 7 other tests on e98c48e0c and here (browser PDF tests, not in the new list); not touched.
