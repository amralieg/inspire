# ft54 result (branch scratch/c98_ft54, base origin/dev e098fb28f; no code change, all five rows already on dev)
REQ-619 ON-DEV 6296ac6b4 + 06f23f410 (600-row list in memoized chunks, background run as transitions); proof: frontend/test/ui/req619FilterChunk.ui.test.mjs + c25Scale600.ui.test.mjs 2 pass 0 fail. Not proven here: Report issue on a 500+ run live and Amr's screenshots (live walk, a later builder).
REQ-620 ON-DEV 873de09af, 006272fda (docs/save folder, walk620); proof: c65Wk3Docs.test.mjs 'REQ-620 selecting all use cases plans PPTX, PDF and Excel and the files hold every use case' + c25AgentPptx + c25AgentPdf 28 pass 0 fail; c34InfogSpread + c33PdfFit 31 pass 0 fail. Showing Amr the 4 files is a live walk (scripts/live_walk/walk620.mjs), not done here.
REQ-621 ON-DEV d0c55cbbd; proof: c28Dialog.test.mjs 'REQ-621 an infographic file is named infograph and the PDF catalog, in every language' (c28Dialog + req610Overview + gi6Brand: 32 pass 0 fail).
REQ-622 ON-DEV 689dd6e2a, 9b9c6220b; proof: req610Overview.test.mjs 'REQ-622 filter over the header, frozen header and ID column, styled header' (same run, 32 pass 0 fail). Column count is 17 by REQ-656, which supersedes 'more columns'.
REQ-623 ON-DEV b7db56ee4, 38bd8d793; proof: gi6Brand 'REQ-623 one-click workbook links every use-case ID', c25AgentPptx GI-3b, c25AgentPdf GI-3a, c34InfogSpread GI-4 (all pass). Link is <app>/<run>/<id> (brand.js:23); ResultsPage.jsx:1060-1064 opens that use case's side panel on load.
Created: no Apps, jobs, alerts, dashboards or Genie spaces.
DONE ff068bc87
