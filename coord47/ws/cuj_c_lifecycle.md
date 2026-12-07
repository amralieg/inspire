# cuj_c lifecycle results (builder 'lifecycle')

| Id | Item | Branch | SHA | Status | Evidence |
|---|---|---|---|---|---|
| C47-CUJ-C20 | Marketplace route (REQ-594d/REQ-774) | state/c47-cuj-c-lifecycle | see git log | AMBER walk / RED code | walk run 841424007235098 (matrix 0, desktop light), /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_lifecycle_mkt4_*; earlier runs mkt/mkt2/mkt3 |
| C47-CUJ-C17 | Uninstall one MVP | | | PENDING: own MVPs not built yet (setup file: builds PENDING) | |
| C47-CUJ-C18 | Bulk undeploy | | | PENDING | |
| C47-CUJ-C21 | Generated-App test lane | | | PENDING | |

## C20 findings
- Built, not "not implemented": route `/api/inspire/value/marketplace` app/backend/implementRoutes.js:2967; UI is the Calculate value dialog step "Market and public data" (CalculateValueDialog.jsx:351 renders StepMacro; step appears only after the plan has economic factors), page `macro:series` lists "Databricks Marketplace" source card (StepMacro.jsx:~200) and `MarketplaceListings` (StepMacro.jsx:29-46) with Request Access link for state != installed (:37).
- Path walked: Review (hash-route fallback, AMBER: Get Started shows no run link; nav 03 Review button did not carry the session) > Edit value > Recalculate > Next x3 > Market step > source cards incl. Databricks Marketplace (shot C20_04). Closed with Escape, nothing saved.
- Live: route answered `200 {"listings":[]}` for factor "Local payment-card fraud incidence"; Request Access not demonstrable live.
  Cause: `GET /api/2.1/marketplace-consumer/listings?query=<word>` on my-uae ignores `query` (the same 10 listings come back for payment/card/fraud/local), then backend/lib/marketplaceListings.js:7-10 keeps only listings whose name/subtitle/categories share a 3+ letter word with the factor; none does. Fix proposal: filter by a better source (marketplace-consumer search endpoint with `query` honored) or accept that empty is correct and say so in the UI ("No Marketplace listing fits").
- RED by code (not yet seen live): for a not-installed listing `accessOf` returns a RELATIVE url `/marketplace/consumer/listings/<id>` (backend/lib/marketplaceListings.js:16) and StepMacro.jsx:37 uses it as `href` unchanged, so it resolves against the App host (databricksapps.com), not the workspace. Fix: prefix the workspace host (DATABRICKS_HOST) in accessOf or in the route.
