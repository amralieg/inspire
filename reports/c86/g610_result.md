REQ-610 B (avg Inspire score in header) PASS: shipped bfd2859ea; live walk run 961317403806005 on my-gcp (build v1.6.2-rc.8-dry from 9c94f56d6, an ancestor of origin/dev d28e84d1d), 1440x900 and 1280x800, avg 5.6, 0 console errors, 0 4xx/5xx (reports/c86/c104w73sr8c1r1_result.md in history, commit 511a58eaa). Header string still on dev: ResultsBusiness.jsx:106 and ResultsPage.jsx:1486.
REQ-610 D (Overview use-case table) DUPLICATE REQ-657: OverviewTable.jsx (bc34f6e4b) was removed by 6393e0d0b because Amr's later ask REQ-657 says no use-case table on Overview.
REQ-610 E (Excel with every column) DUPLICATE REQ-656: Amr's later ask caps the Excel at 15-20 useful columns; Excel download now on the Use cases tab (ResultsPage.jsx:2186, test/req610Overview.test.mjs asserts 15-20).
D-g610-1: REQ-610 is closed as B PASS plus D and E superseded by REQ-657 and REQ-656; reverse if Amr wants the D or E original back. No new code, no App, job or schema created, nothing to delete (D-33).
NOT-RUN: node test req610Overview.test.mjs here (no node_modules); node suites are proven on GitHub CI, serverless node suites held (REQ-1471 hold).
REQ-610 DUPLICATE d28e84d1d B live PASS; D superseded by REQ-657, E superseded by REQ-656
DONE d28e84d1d
