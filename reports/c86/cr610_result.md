# cr610 (REQ-610)

REQ-610 ALREADY-ON-DEV 43b998d47: B (avg Inspire score in the header counts row, reusing avgInspireScore) is on dev as ea05e1f63 and bc34f6e4b; tests app/frontend/test/ui/req611S6.ui.test.mjs 5 pass 0 fail (REQ-610 B cases at lines 43 and 52) and app/frontend/test/req610Overview.test.mjs 6 pass 0 fail (Excel export).
REQ-610 D (Overview table) SUPERSEDED: Amr's later ask REQ-657 ("remove the use cases list altogether from overview, make download as excel into the use cases tab") removed OverviewTable in 468f1866a; Use cases tab holds Download Excel (ResultsPage.jsx, REQ-658).
REQ-610 E (Excel with all columns) SUPERSEDED by REQ-656 ("15-20 col max", DONE, walked): 17 columns, 4 sheets; req610Overview.test.mjs asserts it.
No app code change needed; no new test needed (B and E covered, D removed by Amr's own later ask). noCompanyNames test: pass. Not walked (no code change; REQ-656 walk hz21r6 and REQ-610 walk hz15r7 PASS on dev history).
No Apps, jobs, alerts, dashboards or Genie spaces created.
DONE ab072be7f
