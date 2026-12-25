REQ-E2E-01 (feature) One live chain: Discover -> value -> docs -> Build MVP -> run MVP -> App, dashboard, Genie, alert green.
1. journey.mjs --phase start --tables T: wizard to Discover launch. Evidence: session id, shots.
2. journey.mjs --phase review --session S --wait: Review list, detail, Calculate value. Evidence: value shown.
3. journey_docs.mjs --session S: generate and download every document kind. Evidence: sizes, magic bytes.
4. mvp.mjs --session S --vp desktop --outputs dashboard,alert: build to Open MVP. Evidence: build time, B01-B04 rows.
5. Run the MVP: App, dashboard, Genie and alert each open with data and no errors. Evidence: shot per asset.
Expect: every row PASS in results.json, no skipped step. Cleanup: walk_teardown.py (automatic).
