# cr623 result (REQ-623)
REQ-623 ALREADY-ON-DEV b7db56ee4 (Excel), f811ed03c (PDF), 4fce57608/a0255e5ac (PPTX), GI-4 infographic (c34InfogSpread): every use-case ID in Excel, PDF, PPTX and infographic links to the App use-case page (#/review/<run>/<ID>, side pane).
Tests on origin/dev 43b998d47 (app/frontend, local): gi6Brand + c25AgentPdf + c25AgentPptx 28 pass / 0 fail; c34InfogSpread 11 pass / 0 fail. Each format has a link assertion (gi6Brand 'REQ-623' workbook; c25AgentPdf GI-3a; c25AgentPptx GI-3b; c34InfogSpread GI-4 and C39).
Live proof on dev already: Excel HYPERLINK formulas to the App checked in a downloaded workbook, both viewports, run 820381426882742 (my-gcp), recorded in c104w55r5 (commit 4c0168196). Not re-walked here (HARD STOP: nothing new on my-gcp).
APP: none (no code change). Lines added/removed: src 0/0, tests 0/0. No Apps, jobs or dashboards created.
DONE edfa14de4
