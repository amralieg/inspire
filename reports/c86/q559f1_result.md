REQ-559 dev-satisfied 357905845: origin/dev already has agentModel eec290f51, agent PDF plus value d74c8525f, View/Download/Go to asset 4bc7fb374, agent PPTX plus value 6c9c72fda, value rank fix 3e3248e45 (all verified ancestors of origin/dev). No code change on this branch; no missing site found.
REQ-559 PASS (tests) 357905845: node --test c25AgentPdf, c25AgentPdfRank, c25AgentPptx = 23/23 pass after npm ci in app/frontend; backend noCompanyNames 11/11 pass. GitHub CI run for dev head was still pending at 06:12Z (run 50453008620).
REQ-559 NOT-WALKABLE 357905845: Generate docs needs a finished discovery run on an installed App (same reason as q559g7r1, REQ-AUD-16); the ui/c25DocActions Playwright test is GitHub-CI-only. No App, job or asset created, nothing to delete.
DONE 357905845
